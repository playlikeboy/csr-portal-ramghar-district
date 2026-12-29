import 'server-only';
import {and, eq, isNull, like, notLike, sql} from 'drizzle-orm';
import {diffRecord} from '@/lib/record-diff';
import {getDb, schema, withTransaction} from '../db';
import type {Role} from '../db/schema';
import type {Actor} from '../authz';
import {audit} from '../audit';
import {assertPermission, ForbiddenError, ROLE_LABELS} from '../rbac';
import {hashPassword, passwordPolicyError} from '../password';
import {UserFacingError} from '../action';
import {notifyUsers} from '../notifications';

/**
 * Account administration (SYSTEM_ADMIN via `user.manage`).
 * Users are only ever created here or by organization registration — never via the open sign-up endpoint.
 */

const DEPARTMENT_ROLES: Role[] = ['DEPARTMENT_SUBMITTER', 'DEPARTMENT_REVIEWER'];
const ORG_ROLES: Role[] = ['CORPORATE_USER', 'IMPLEMENTING_AGENCY_USER'];
/** Roles that carry decision authority. An administrator may assign them to others, never to themselves. */
const PRIVILEGED: Role[] = ['COMPETENT_AUTHORITY', 'DISTRICT_CSR_NODAL_OFFICER', 'SYSTEM_ADMIN', 'AUDITOR_READ_ONLY'];

async function validateScope(role: Role, departmentId: string | null, organizationId: string | null) {
  const db = getDb();
  if (DEPARTMENT_ROLES.includes(role)) {
    if (!departmentId) throw new UserFacingError('Department users must belong to a department.');
    const [d] = await db.select({id: schema.department.id, active: schema.department.active}).from(schema.department).where(eq(schema.department.id, departmentId));
    if (!d?.active) throw new UserFacingError('Choose an active department.');
  }
  if (ORG_ROLES.includes(role)) {
    if (!organizationId) throw new UserFacingError('Company and agency users must belong to an organization.');
    const [o] = await db.select({kind: schema.organization.kind}).from(schema.organization).where(and(eq(schema.organization.id, organizationId), isNull(schema.organization.deletedAt)));
    if (!o) throw new UserFacingError('Organization not found.');
    if (role === 'CORPORATE_USER' && o.kind !== 'CORPORATE') throw new UserFacingError('Corporate users must belong to a corporate organization.');
    if (role === 'IMPLEMENTING_AGENCY_USER' && o.kind !== 'IMPLEMENTING_AGENCY') throw new UserFacingError('Agency users must belong to an implementing agency.');
  }
  return {
    departmentId: DEPARTMENT_ROLES.includes(role) ? departmentId : null,
    organizationId: ORG_ROLES.includes(role) ? organizationId : null,
  };
}

export async function createUser(
  actor: Actor,
  input: {name: string; email: string; role: Role; designation?: string | null; phone?: string | null; departmentId?: string | null; organizationId?: string | null; tempPassword: string},
) {
  assertPermission(actor.role, 'user.manage');
  const pwErr = passwordPolicyError(input.tempPassword);
  if (pwErr) throw new UserFacingError(pwErr);
  const email = input.email.trim().toLowerCase();
  const [exists] = await getDb().select({id: schema.user.id}).from(schema.user).where(eq(schema.user.email, email));
  if (exists) throw new UserFacingError('An account with this email already exists.');
  const scope = await validateScope(input.role, input.departmentId ?? null, input.organizationId ?? null);
  const id = crypto.randomUUID();
  const hash = await hashPassword(input.tempPassword);
  await withTransaction(async (tx) => {
    await tx.insert(schema.user).values({id, name: input.name.trim(), email, emailVerified: true, role: input.role, designation: input.designation ?? null, phone: input.phone ?? null, ...scope});
    await tx.insert(schema.account).values({id: crypto.randomUUID(), accountId: id, providerId: 'credential', userId: id, password: hash});
    if (scope.organizationId) await tx.insert(schema.organizationMember).values({organizationId: scope.organizationId, userId: id, memberRole: 'MEMBER'});
    await audit(actor, {action: 'user.create', targetType: 'user', targetId: id, summary: `${input.name} <${email}> as ${ROLE_LABELS[input.role].label}`, after: {role: input.role, ...scope}}, tx);
  });
  return {id};
}

export async function setUserActive(actor: Actor, userId: string, isActive: boolean, reason: string) {
  assertPermission(actor.role, 'user.manage');
  if (userId === actor.id && !isActive) throw new UserFacingError('You cannot deactivate your own account.');
  const [u] = await getDb().select().from(schema.user).where(eq(schema.user.id, userId));
  if (!u) throw new UserFacingError('User not found.');
  await withTransaction(async (tx) => {
    await tx.update(schema.user).set({isActive}).where(eq(schema.user.id, userId));
    // Deactivation ends every open session immediately.
    if (!isActive) await tx.delete(schema.session).where(eq(schema.session.userId, userId));
    await audit(actor, {action: isActive ? 'user.activate' : 'user.deactivate', targetType: 'user', targetId: userId, summary: `${u.name} <${u.email}>${reason ? ` — ${reason}` : ''}`, before: {isActive: u.isActive}, after: {isActive}}, tx);
  });
}

export async function resetUserPassword(actor: Actor, userId: string, tempPassword: string) {
  assertPermission(actor.role, 'user.manage');
  const pwErr = passwordPolicyError(tempPassword);
  if (pwErr) throw new UserFacingError(pwErr);
  const [u] = await getDb().select().from(schema.user).where(eq(schema.user.id, userId));
  if (!u) throw new UserFacingError('User not found.');
  const hash = await hashPassword(tempPassword);
  await withTransaction(async (tx) => {
    const updated = await tx
      .update(schema.account)
      .set({password: hash})
      .where(and(eq(schema.account.userId, userId), eq(schema.account.providerId, 'credential')))
      .returning({id: schema.account.id});
    if (updated.length === 0) await tx.insert(schema.account).values({id: crypto.randomUUID(), accountId: userId, providerId: 'credential', userId, password: hash});
    await tx.delete(schema.session).where(eq(schema.session.userId, userId));
    await audit(actor, {action: 'user.reset_password', targetType: 'user', targetId: userId, summary: `Temporary password set for ${u.email}; sessions ended`}, tx);
  });
  await notifyUsers([userId], {event: 'ORG_VERIFIED', title: 'Your password was reset by an administrator', body: 'Sign in with the temporary password you were given and change it from your account page.', href: '/account'});
}

export async function changeUserRole(
  actor: Actor,
  userId: string,
  input: {role: Role; departmentId?: string | null; organizationId?: string | null; reason: string},
) {
  assertPermission(actor.role, 'user.manage');
  if (userId === actor.id) throw new ForbiddenError('You cannot change your own role. Ask another administrator.');
  if (!input.reason.trim()) throw new UserFacingError('Record a reason for the role change.');
  const [u] = await getDb().select().from(schema.user).where(eq(schema.user.id, userId));
  if (!u) throw new UserFacingError('User not found.');
  const scope = await validateScope(input.role, input.departmentId ?? null, input.organizationId ?? null);
  await withTransaction(async (tx) => {
    await tx.update(schema.user).set({role: input.role, ...scope}).where(eq(schema.user.id, userId));
    // Ending sessions forces the new permissions to apply at next sign-in.
    await tx.delete(schema.session).where(eq(schema.session.userId, userId));
    await audit(
      actor,
      {
        action: 'user.change_role',
        targetType: 'user',
        targetId: userId,
        summary: `${u.email}: ${ROLE_LABELS[u.role].label} → ${ROLE_LABELS[input.role].label}${PRIVILEGED.includes(input.role) ? ' (privileged role)' : ''} — ${input.reason}`,
        before: {role: u.role, departmentId: u.departmentId, organizationId: u.organizationId},
        after: {role: input.role, ...scope},
      },
      tx,
    );
  });
}

export async function updateUserProfile(actor: Actor, userId: string, input: {name: string; email: string; designation: string | null; phone: string | null}): Promise<void> {
  assertPermission(actor.role, 'user.manage');
  await withTransaction(async (tx) => {
    const [u] = await tx.select().from(schema.user).where(eq(schema.user.id, userId)).for('update');
    if (!u) throw new UserFacingError('User not found.');
    const values = {...input, email: input.email.toLowerCase()};
    const changes = diffRecord(u, values);
    if (changes.fields.length === 0) return;
    if (changes.fields.includes('email')) {
      // An own change asks for the password, so that a device left open is not enough.
      if (userId === actor.id) throw new UserFacingError('Change your own sign-in email on your account page.');
      const [taken] = await tx.select({id: schema.user.id}).from(schema.user).where(eq(schema.user.email, values.email));
      if (taken) throw new UserFacingError('An account with this email already exists.');
      // Reset links that went to the old address must stop working.
      await tx.delete(schema.verification).where(and(eq(schema.verification.value, userId), like(schema.verification.identifier, 'reset-password:%')));
      await tx.delete(schema.session).where(eq(schema.session.userId, userId));
    }
    await tx.update(schema.user).set({...values, updatedAt: new Date()}).where(eq(schema.user.id, userId));
    await audit(actor, {action: 'user.update', targetType: 'user', targetId: userId, summary: `Profile updated for ${values.email}`, before: changes.before, after: changes.after}, tx);
  });
}

const FOREIGN_KEY_VIOLATION = '23503';
const isForeignKeyViolation = (err: unknown): boolean => {
  const e = err as {code?: string; cause?: {code?: string}} | null;
  return e?.code === FOREIGN_KEY_VIOLATION || e?.cause?.code === FOREIGN_KEY_VIOLATION;
};

/** Deletes a login that has done no work yet. One with work on record can only be deactivated, so its name stays on that work. */
export async function deleteUser(actor: Actor, userId: string, reason: string): Promise<void> {
  assertPermission(actor.role, 'user.manage');
  if (userId === actor.id) throw new UserFacingError('You cannot delete your own account.');
  const inUse = new UserFacingError('This person has work on record. Deactivate the account instead.');
  try {
    await withTransaction(async (tx) => {
      const [u] = await tx.select().from(schema.user).where(eq(schema.user.id, userId)).for('update');
      if (!u) throw new UserFacingError('User not found.');
      // The audit trail finds names by user id. Setting up one's own login is not work.
      const [work] = await tx
        .select({id: schema.auditEvent.id})
        .from(schema.auditEvent)
        .where(and(eq(schema.auditEvent.actorUserId, userId), notLike(schema.auditEvent.action, 'mfa.%'), sql`${schema.auditEvent.targetId} is distinct from ${userId}`))
        .limit(1);
      if (work) throw inUse;
      await tx.delete(schema.user).where(eq(schema.user.id, userId));
      await audit(actor, {action: 'user.delete', targetType: 'user', targetId: userId, summary: `${u.name} <${u.email}> deleted. ${reason}`, before: {name: u.name, email: u.email, role: u.role, departmentId: u.departmentId, organizationId: u.organizationId}, after: {reason}}, tx);
    });
  } catch (err) {
    if (isForeignKeyViolation(err)) throw inUse;
    throw err;
  }
}

export async function resetUserMfa(actor: Actor, userId: string, reason: string) {
  assertPermission(actor.role, 'user.manage');
  const [u] = await getDb().select().from(schema.user).where(eq(schema.user.id, userId));
  if (!u) throw new UserFacingError('User not found.');
  await withTransaction(async (tx) => {
    await tx
      .update(schema.user)
      .set({mfaEnabled: false, mfaSecret: null, mfaVerifiedAt: null, updatedAt: new Date()})
      .where(eq(schema.user.id, userId));
    await tx.delete(schema.session).where(eq(schema.session.userId, userId));
    await audit(
      actor,
      {
        action: 'user.reset_mfa',
        targetType: 'user',
        targetId: userId,
        summary: `Reset authenticator MFA for ${u.email}${reason ? ` — ${reason}` : ''}`,
        before: {mfaEnabled: u.mfaEnabled},
        after: {mfaEnabled: false},
      },
      tx,
    );
  });
  await notifyUsers([userId], {
    event: 'ORG_VERIFIED',
    title: 'Your MFA authenticator was reset by an administrator',
    body: 'Sign in again and scan a fresh authenticator QR code on the MFA setup screen.',
    href: '/mfa',
  });
}

/** Generates a policy-compliant temporary password (shown once to the administrator). */
export function generateTempPassword(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  let s = '';
  for (const b of bytes) s += alphabet[b % alphabet.length];
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}7`;
}
