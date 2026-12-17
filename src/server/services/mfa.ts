import 'server-only';
import {eq} from 'drizzle-orm';
import {audit} from '../audit';
import type {Actor} from '../authz';
import {getDb, schema} from '../db';
import type {Role} from '../db/schema';
import {UserFacingError} from '../action';

export const MFA_REQUIRED_ROLES: ReadonlySet<Role> = new Set([
  'COMPETENT_AUTHORITY',
  'DISTRICT_CSR_NODAL_OFFICER',
  'SYSTEM_ADMIN',
]);

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function isAuthorityMfaRole(role: Role): boolean {
  return MFA_REQUIRED_ROLES.has(role);
}

export function generateBase32Secret(byteLength = 20): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  let bits = 0;
  let value = 0;
  let out = '';
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return out;
}

function decodeBase32(secret: string): Uint8Array {
  const clean = secret.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

async function totpAtCounter(secret: string, counter: number): Promise<string> {
  const keyBytes = decodeBase32(secret);
  const key = await crypto.subtle.importKey(
    'raw',
    keyBytes.buffer as ArrayBuffer,
    {name: 'HMAC', hash: 'SHA-1'},
    false,
    ['sign'],
  );
  const counterBuf = new ArrayBuffer(8);
  const view = new DataView(counterBuf);
  const hi = Math.floor(counter / 0x100000000);
  const lo = counter >>> 0;
  view.setUint32(0, hi, false);
  view.setUint32(4, lo, false);
  const hmac = new Uint8Array(await crypto.subtle.sign('HMAC', key, counterBuf));
  const offset = hmac[hmac.length - 1]! & 0x0f;
  const code =
    ((hmac[offset]! & 0x7f) << 24) |
    ((hmac[offset + 1]! & 0xff) << 16) |
    ((hmac[offset + 2]! & 0xff) << 8) |
    (hmac[offset + 3]! & 0xff);
  return String(code % 1_000_000).padStart(6, '0');
}

export async function generateCurrentTotpCode(secret: string, nowMs = Date.now()): Promise<string> {
  return totpAtCounter(secret, Math.floor(nowMs / 30_000));
}

export async function verifyTotpCode(secret: string, token: string, nowMs = Date.now()): Promise<boolean> {
  const clean = token.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(clean)) return false;
  const counter = Math.floor(nowMs / 30_000);
  for (const delta of [-1, 0, 1]) {
    const candidate = await totpAtCounter(secret, counter + delta);
    if (candidate === clean) return true;
  }
  return false;
}

export function buildOtpAuthUri(email: string, secret: string): string {
  const issuer = encodeURIComponent('Ramgarh CSR Connect');
  const label = encodeURIComponent(`Ramgarh CSR Connect:${email}`);
  return `otpauth://totp/${label}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
}

export async function getUserMfaSummary(userId: string, role: Role) {
  const [row] = await getDb()
    .select({mfaEnabled: schema.user.mfaEnabled, mfaVerifiedAt: schema.user.mfaVerifiedAt, hasSecret: schema.user.mfaSecret})
    .from(schema.user)
    .where(eq(schema.user.id, userId));
  void role;
  return {
    enabled: Boolean(row?.mfaEnabled),
    hasPendingSecret: Boolean(!row?.mfaEnabled && row?.hasSecret),
    verifiedAt: row?.mfaVerifiedAt ?? null,
    required: false,
    enforcedInProduction: false,
  };
}

export async function beginMfaEnrollment(actor: Actor) {
  const secret = generateBase32Secret();
  await getDb()
    .update(schema.user)
    .set({mfaSecret: secret, mfaEnabled: false, updatedAt: new Date()})
    .where(eq(schema.user.id, actor.id));
  await audit(actor, {
    action: 'mfa.enrollment.started',
    targetType: 'user',
    targetId: actor.id,
    summary: `Started authenticator MFA setup for ${actor.email}.`,
  });
  return {secret, otpauthUri: buildOtpAuthUri(actor.email, secret)};
}

export async function confirmMfaEnrollment(actor: Actor, sessionToken: string | null, code: string) {
  const db = getDb();
  const [u] = await db
    .select({mfaSecret: schema.user.mfaSecret})
    .from(schema.user)
    .where(eq(schema.user.id, actor.id));
  if (!u?.mfaSecret) throw new UserFacingError('Start MFA setup first to generate an authenticator key.');
  const valid = await verifyTotpCode(u.mfaSecret, code);
  if (!valid) throw new UserFacingError('Invalid 6-digit verification code. Check your authenticator clock and retry.');
  const now = new Date();
  await db
    .update(schema.user)
    .set({mfaEnabled: true, mfaVerifiedAt: now, updatedAt: now})
    .where(eq(schema.user.id, actor.id));
  if (sessionToken) {
    await db.update(schema.session).set({mfaCompletedAt: now}).where(eq(schema.session.token, sessionToken));
  }
  await audit(actor, {
    action: 'mfa.enabled',
    targetType: 'user',
    targetId: actor.id,
    summary: `Enabled authenticator MFA for ${actor.email}.`,
  });
}

export async function verifyMfaSession(actor: Actor, sessionToken: string | null, code: string) {
  const db = getDb();
  const [u] = await db
    .select({mfaEnabled: schema.user.mfaEnabled, mfaSecret: schema.user.mfaSecret})
    .from(schema.user)
    .where(eq(schema.user.id, actor.id));
  if (!u?.mfaEnabled || !u.mfaSecret) throw new UserFacingError('MFA is not configured on this account.');
  const valid = await verifyTotpCode(u.mfaSecret, code);
  if (!valid) throw new UserFacingError('Invalid 6-digit code. Please enter the current authenticator code.');
  const now = new Date();
  if (sessionToken) {
    await db.update(schema.session).set({mfaCompletedAt: now}).where(eq(schema.session.token, sessionToken));
  }
  await audit(actor, {
    action: 'mfa.verified',
    targetType: 'user',
    targetId: actor.id,
    summary: `Verified MFA challenge for ${actor.email}.`,
  });
}

export async function skipMfaSession(actor: Actor, sessionToken: string | null) {
  const db = getDb();
  const now = new Date();
  if (sessionToken) {
    await db.update(schema.session).set({mfaCompletedAt: now}).where(eq(schema.session.token, sessionToken));
  }
  await audit(actor, {
    action: 'mfa.skipped',
    targetType: 'user',
    targetId: actor.id,
    summary: `Skipped optional MFA step for ${actor.email}.`,
  });
}

export async function disableMfaForUser(actor: Actor, code?: string) {
  const db = getDb();
  const [u] = await db
    .select({mfaEnabled: schema.user.mfaEnabled, mfaSecret: schema.user.mfaSecret})
    .from(schema.user)
    .where(eq(schema.user.id, actor.id));
  if (!u?.mfaEnabled) return;
  const trimmed = code?.trim() ?? '';
  if (trimmed.length > 0 && u.mfaSecret) {
    const valid = await verifyTotpCode(u.mfaSecret, trimmed);
    if (!valid) throw new UserFacingError('Enter a valid 6-digit authenticator code (or leave blank to disable).');
  }
  await db
    .update(schema.user)
    .set({mfaEnabled: false, mfaSecret: null, mfaVerifiedAt: null, updatedAt: new Date()})
    .where(eq(schema.user.id, actor.id));
  await audit(actor, {
    action: 'mfa.disabled',
    targetType: 'user',
    targetId: actor.id,
    summary: `Disabled optional authenticator MFA for ${actor.email}.`,
  });
}
