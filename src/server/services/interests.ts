import 'server-only';
import {and, eq, inArray} from 'drizzle-orm';
import {getDb, schema, withTransaction} from '../db';
import type {Actor} from '../authz';
import {audit} from '../audit';
import {notifyRoles, notifyUsers} from '../notifications';
import {assertPermission, ForbiddenError} from '../rbac';
import {UserFacingError} from '../action';
import {assertNotFrozen} from './freeze';
import {getProjectById} from './projects';
import {getOwnOrganization} from './partner';
import {todayIST} from '@/lib/format';

/** Only these listing states accept new expressions of interest. */
const OPEN_FOR_INTEREST = ['PUBLISHED', 'INTEREST_RECEIVED', 'PARTNERSHIP_IN_PROGRESS'] as const;

export interface ExpressInterestInput {
  projectId: string;
  interestScope: string;
  proposedSupport: string | null;
  indicativeAmount: string | null;
  contactUserId: string;
  acknowledgedNonCommitment: boolean;
}

/**
 * Records an expression of interest. This is NOT a CSR commitment, sanction or transfer of funds.
 * Requires a verified organization so that the district team only spends follow-up effort on vetted partners.
 */
export async function expressInterest(actor: Actor, input: ExpressInterestInput) {
  assertPermission(actor.role, 'interest.create');
  if (!input.acknowledgedNonCommitment) throw new UserFacingError('Please confirm that you understand an expression of interest is not a commitment.');
  const org = await getOwnOrganization(actor);
  if (org.verificationStatus !== 'VERIFIED') {
    throw new UserFacingError('Your organization must be verified by the District CSR Cell before expressing interest. Complete your profile and upload registration documents.');
  }
  const p = await getProjectById(input.projectId);
  if (!p || !(OPEN_FOR_INTEREST as readonly string[]).includes(p.status)) throw new UserFacingError('This project is not currently open for expressions of interest.');
  await assertNotFrozen('project', p.id);

  // The named contact must be an active member of the same organization.
  const [contact] = await getDb()
    .select({userId: schema.organizationMember.userId, isActive: schema.user.isActive})
    .from(schema.organizationMember)
    .innerJoin(schema.user, eq(schema.user.id, schema.organizationMember.userId))
    .where(and(eq(schema.organizationMember.organizationId, org.id), eq(schema.organizationMember.userId, input.contactUserId)));
  if (!contact || !contact.isActive) throw new ForbiddenError('Choose an active member of your organization as the contact.');

  const [existing] = await getDb()
    .select({id: schema.partnerInterest.id})
    .from(schema.partnerInterest)
    .where(
      and(
        eq(schema.partnerInterest.projectId, p.id),
        eq(schema.partnerInterest.organizationId, org.id),
        inArray(schema.partnerInterest.status, ['NEW', 'ACKNOWLEDGED', 'MEETING_SCHEDULED', 'DUE_DILIGENCE']),
      ),
    );
  if (existing) throw new UserFacingError('Your organization already has an open expression of interest for this project. Track it under “Our interests”.');

  const id = crypto.randomUUID();
  await withTransaction(async (tx) => {
    await tx.insert(schema.partnerInterest).values({
      id,
      projectId: p.id,
      organizationId: org.id,
      contactUserId: input.contactUserId,
      interestScope: input.interestScope,
      proposedSupport: input.proposedSupport,
      indicativeAmount: input.indicativeAmount,
      status: 'NEW',
    });
    await tx.insert(schema.interestActivity).values({
      interestId: id,
      activityType: 'STATUS',
      occurredOn: todayIST(),
      summary: `Expression of interest submitted by ${actor.name}. Non-binding; not a CSR commitment.`,
      actorUserId: actor.id,
    });
    await audit(actor, {action: 'interest.create', targetType: 'partner_interest', targetId: id, summary: `${org.displayName ?? org.legalName} → ${p.referenceNumber}`, after: {projectId: p.id, indicativeAmount: input.indicativeAmount}}, tx);
  });
  await notifyRoles(['DISTRICT_CSR_NODAL_OFFICER'], {
    event: 'INTEREST_RECEIVED',
    title: `Interest received: ${p.referenceNumber} · ${p.title}`,
    body: `${org.displayName ?? org.legalName} expressed interest. Scope: ${input.interestScope.slice(0, 180)}`,
    href: '/admin/partner-interests',
  });
  if (input.contactUserId !== actor.id) {
    await notifyUsers([input.contactUserId], {event: 'INTEREST_RECEIVED', title: `You are the contact for an interest in ${p.title}`, href: actor.role === 'CORPORATE_USER' ? '/corporate/interests' : '/agency/discover'});
  }
  return {id};
}

/** Bookmark toggle — personal, scoped to the signed-in user, only for publicly listed projects. */
export async function toggleBookmark(actor: Actor, projectId: string): Promise<{saved: boolean}> {
  await getOwnOrganization(actor);
  const p = await getProjectById(projectId);
  if (!p) throw new UserFacingError('Project not found.');
  const db = getDb();
  const where = and(eq(schema.projectBookmark.userId, actor.id), eq(schema.projectBookmark.projectId, projectId));
  const [row] = await db.select().from(schema.projectBookmark).where(where);
  if (row) {
    await db.delete(schema.projectBookmark).where(where);
    return {saved: false};
  }
  await db.insert(schema.projectBookmark).values({userId: actor.id, projectId});
  return {saved: true};
}

/** A company may withdraw its own open interest (records why). */
export async function withdrawInterest(actor: Actor, interestId: string, reason: string) {
  const org = await getOwnOrganization(actor);
  const [i] = await getDb().select().from(schema.partnerInterest).where(eq(schema.partnerInterest.id, interestId));
  if (!i || i.organizationId !== org.id) throw new ForbiddenError('This interest belongs to another organization.');
  if (i.status === 'CONVERTED' || i.status === 'CLOSED') throw new UserFacingError('This interest is already closed.');
  await assertNotFrozen('project', i.projectId);
  await withTransaction(async (tx) => {
    await tx.update(schema.partnerInterest).set({status: 'CLOSED', nextAction: null, nextActionDue: null}).where(eq(schema.partnerInterest.id, interestId));
    await tx.insert(schema.interestActivity).values({interestId, activityType: 'STATUS', occurredOn: todayIST(), summary: `Withdrawn by the organization: ${reason}`, actorUserId: actor.id});
    await audit(actor, {action: 'interest.withdraw', targetType: 'partner_interest', targetId: interestId, summary: reason}, tx);
  });
  if (i.assignedUserId) await notifyUsers([i.assignedUserId], {event: 'INTEREST_UPDATED', title: 'An expression of interest was withdrawn', body: reason, href: '/admin/partner-interests'});
}
