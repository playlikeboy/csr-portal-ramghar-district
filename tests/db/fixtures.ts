import {and, eq} from 'drizzle-orm';
import type {Actor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import type {DirectProject} from '@/server/direct-project-input';

/** A signed-in demo user with this role. */
export async function actorFor(role: Actor['role'], email?: string): Promise<Actor> {
  const [u] = await getDb()
    .select()
    .from(schema.user)
    .where(and(eq(schema.user.role, role), eq(schema.user.isActive, true), email ? eq(schema.user.email, email) : undefined))
    .limit(1);
  if (!u) throw new Error(`The demo data has no ${role}. Run scripts/seed.ts on the local database first.`);
  return {...u, mfaEnabled: false, mfaCompleted: true, hasSeenGuide: true, ip: null, userAgent: 'vitest'} as unknown as Actor;
}

/** The project form as an officer would fill it in. */
export const directProject = (patch: Partial<DirectProject> & Pick<DirectProject, 'title' | 'departmentId' | 'blockId'>): DirectProject => ({
  financialYear: '2024-25',
  sector: 'EDUCATION',
  panchayat: null,
  village: null,
  needStatement: 'Test need',
  sanctionLetterNo: 'TEST/1',
  sanctionLetterDate: '2024-06-01',
  sanctionedAmount: 500_000,
  releasedAmount: 200_000,
  releasedDate: null,
  expenditureVerified: 100_000,
  targetBeneficiaries: null,
  progressBucket: 'IN_PROGRESS',
  physicalPercent: 20,
  corporateId: null,
  agencyId: null,
  documentId: null,
  coverImageUrl: null,
  ...patch,
});
