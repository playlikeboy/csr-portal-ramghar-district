/**
 * Ensures active CORPORATE_USER login credentials exist for the official Ramgarh CSR partner companies
 * (PVUNL, CCL, Dayal Steels). Safe and idempotent to run standalone without wiping existing data.
 */
import 'dotenv/config';
import {and, eq, ilike, isNull} from 'drizzle-orm';
import * as s from '../src/server/db/schema';
import {hashPassword} from '../src/server/password';
import {connect} from './db-client';

export interface PartnerLoginSpec {
  email: string;
  name: string;
  designation: string;
  orgKey: 'pvunlId' | 'cclId' | 'dayalId';
}

export const OFFICIAL_PARTNER_LOGINS: readonly PartnerLoginSpec[] = [
  {
    email: 'pvunl@demo.ramgarh-csr.in',
    name: 'PVUNL CSR Desk',
    designation: 'CSR Representative — Patratu Vidyut Utpadan Nigam Ltd.',
    orgKey: 'pvunlId',
  },
  {
    email: 'ccl@demo.ramgarh-csr.in',
    name: 'CCL CSR Desk',
    designation: 'CSR Representative — Central Coalfields Limited',
    orgKey: 'cclId',
  },
  {
    email: 'dayal@demo.ramgarh-csr.in',
    name: 'Dayal Steels CSR Desk',
    designation: 'CSR Representative — Dayal Steels',
    orgKey: 'dayalId',
  },
] as const;

type DbHandle = ReturnType<typeof connect>['db'];

export async function ensurePartnerLogins(
  db: DbHandle,
  orgIds: {pvunlId: string; cclId: string; dayalId: string},
  password = process.env.SEED_DEMO_PASSWORD ?? 'Ramgarh@Demo2026',
) {
  const pwHash = await hashPassword(password);

  for (const spec of OFFICIAL_PARTNER_LOGINS) {
    const orgId = orgIds[spec.orgKey];
    const [existing] = await db.select({id: s.user.id}).from(s.user).where(eq(s.user.email, spec.email));

    let userId: string;
    if (existing) {
      userId = existing.id;
      await db
        .update(s.user)
        .set({
          name: spec.name,
          role: 'CORPORATE_USER',
          designation: spec.designation,
          organizationId: orgId,
          emailVerified: true,
          isActive: true,
        })
        .where(eq(s.user.id, userId));
    } else {
      userId = crypto.randomUUID();
      await db.insert(s.user).values({
        id: userId,
        name: spec.name,
        email: spec.email,
        emailVerified: true,
        role: 'CORPORATE_USER',
        designation: spec.designation,
        organizationId: orgId,
        isActive: true,
      });
    }

    const [cred] = await db
      .select({id: s.account.id})
      .from(s.account)
      .where(and(eq(s.account.userId, userId), eq(s.account.providerId, 'credential')));
    if (cred) {
      await db.update(s.account).set({password: pwHash}).where(eq(s.account.id, cred.id));
    } else {
      await db.insert(s.account).values({
        id: crypto.randomUUID(),
        accountId: userId,
        providerId: 'credential',
        userId,
        password: pwHash,
      });
    }

    const [member] = await db
      .select({id: s.organizationMember.id})
      .from(s.organizationMember)
      .where(and(eq(s.organizationMember.organizationId, orgId), eq(s.organizationMember.userId, userId)));
    if (!member) {
      await db.insert(s.organizationMember).values({
        organizationId: orgId,
        userId,
        memberRole: 'ADMIN',
        isAuthorizedContact: true,
      });
    }
  }
}

async function resolveOfficialOrgIds(db: DbHandle) {
  const findOrg = async (pattern: string) => {
    const [row] = await db
      .select({id: s.organization.id})
      .from(s.organization)
      .where(and(eq(s.organization.kind, 'CORPORATE'), isNull(s.organization.deletedAt), ilike(s.organization.legalName, pattern)));
    return row?.id ?? null;
  };
  const pvunlId = await findOrg('%PVUNL%');
  const cclId = await findOrg('%Central Coalfields%');
  const dayalId = await findOrg('%Dayal Steels%');
  if (!pvunlId || !cclId || !dayalId) {
    throw new Error(`Missing official corporate organization(s): pvunl=${pvunlId}, ccl=${cclId}, dayal=${dayalId}`);
  }
  return {pvunlId, cclId, dayalId};
}

if (require.main === module) {
  (async () => {
    const {db, close} = connect();
    try {
      const orgIds = await resolveOfficialOrgIds(db);
      await ensurePartnerLogins(db, orgIds);
      console.log('Ensured CSR partner logins:', OFFICIAL_PARTNER_LOGINS.map((l) => l.email).join(', '));
    } finally {
      await close();
    }
  })().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
