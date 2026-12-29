import 'server-only';
import {and, asc, desc, eq, inArray, isNull, ne, not, sql} from 'drizzle-orm';
import {alias} from 'drizzle-orm/pg-core';
import {getDb, schema, withTransaction, type Tx} from '../db';
import type {Actor} from '../authz';
import {audit} from '../audit';
import {can, ForbiddenError} from '../rbac';
import {UserFacingError} from '../action';
import {notifyRoles, notifyUsers} from '../notifications';
import {assertNotFrozen, projectIsFrozen} from './freeze';
import {getProjectById, getWritableProject, transitionProject} from './projects';
import {availableTransitions} from '../workflow';
import {buildTransitionContext} from './projects';
import {log} from '../log';
import {todayIST} from '@/lib/format';

export type InterestStatus = (typeof schema.interestStatusEnum.enumValues)[number];
export type PartnershipStatus = (typeof schema.partnershipStatusEnum.enumValues)[number];

/* ───────────── Partner interests ───────────── */

export async function listInterests() {
  const assignee = alias(schema.user, 'assignee');
  return getDb()
    .select({
      id: schema.partnerInterest.id,
      status: schema.partnerInterest.status,
      interestScope: schema.partnerInterest.interestScope,
      proposedSupport: schema.partnerInterest.proposedSupport,
      indicativeAmount: schema.partnerInterest.indicativeAmount,
      nextAction: schema.partnerInterest.nextAction,
      nextActionDue: schema.partnerInterest.nextActionDue,
      createdAt: schema.partnerInterest.createdAt,
      updatedAt: schema.partnerInterest.updatedAt,
      isDemo: schema.partnerInterest.isDemo,
      projectId: schema.project.id,
      projectTitle: schema.project.title,
      projectRef: schema.project.referenceNumber,
      projectStatus: schema.project.status,
      sector: schema.project.sector,
      blockId: schema.project.blockId,
      blockName: schema.administrativeUnit.name,
      organizationId: schema.organization.id,
      organizationName: schema.organization.legalName,
      organizationVerification: schema.organization.verificationStatus,
      assignedUserId: schema.partnerInterest.assignedUserId,
      assignedName: assignee.name,
    })
    .from(schema.partnerInterest)
    .innerJoin(schema.project, eq(schema.project.id, schema.partnerInterest.projectId))
    .innerJoin(schema.organization, eq(schema.organization.id, schema.partnerInterest.organizationId))
    .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, schema.project.blockId))
    .leftJoin(assignee, eq(assignee.id, schema.partnerInterest.assignedUserId))
    .where(isNull(schema.project.deletedAt))
    .orderBy(desc(schema.partnerInterest.createdAt));
}
export type InterestListRow = Awaited<ReturnType<typeof listInterests>>[number];

/** What the officer's edit form needs from an interest. */
export const toEditableInterest = (r: InterestListRow) => ({
  id: r.id,
  name: `${r.organizationName} → ${r.projectRef}`,
  interestScope: r.interestScope,
  proposedSupport: r.proposedSupport,
  indicativeAmount: r.indicativeAmount,
  nextAction: r.nextAction,
  nextActionDue: r.nextActionDue,
  updatedAt: r.updatedAt,
});

export async function getInterestDetail(id: string) {
  const db = getDb();
  const rows = (await listInterests()).filter((r) => r.id === id);
  const row = rows[0];
  if (!row) return null;
  const contact = alias(schema.user, 'contact');
  const [[extra], activities, partnerships] = await Promise.all([
    db
      .select({
        // An interest that the office recorded for a company without a login names the officer. Show the company's own contact.
        contactName: sql<string | null>`case when ${contact.organizationId} = ${schema.organization.id} then ${contact.name} else ${schema.organization.csrContactName} end`,
        contactEmail: sql<string | null>`case when ${contact.organizationId} = ${schema.organization.id} then ${contact.email} else ${schema.organization.csrContactEmail} end`,
        contactDesignation: sql<string | null>`case when ${contact.organizationId} = ${schema.organization.id} then ${contact.designation} end`,
      })
      .from(schema.partnerInterest)
      .innerJoin(contact, eq(contact.id, schema.partnerInterest.contactUserId))
      .innerJoin(schema.organization, eq(schema.organization.id, schema.partnerInterest.organizationId))
      .where(eq(schema.partnerInterest.id, id)),
    db
      .select({
        id: schema.interestActivity.id,
        activityType: schema.interestActivity.activityType,
        occurredOn: schema.interestActivity.occurredOn,
        participants: schema.interestActivity.participants,
        summary: schema.interestActivity.summary,
        nextAction: schema.interestActivity.nextAction,
        createdAt: schema.interestActivity.createdAt,
        actorName: schema.user.name,
      })
      .from(schema.interestActivity)
      .leftJoin(schema.user, eq(schema.user.id, schema.interestActivity.actorUserId))
      .where(eq(schema.interestActivity.interestId, id))
      .orderBy(desc(schema.interestActivity.occurredOn), desc(schema.interestActivity.createdAt)),
    db.select({id: schema.partnership.id, agreementReference: schema.partnership.agreementReference, status: schema.partnership.status}).from(schema.partnership).where(eq(schema.partnership.interestId, id)),
  ]);
  return {...row, ...extra, activities, partnerships};
}

/** Active district users who can own follow-up. */
export async function listFollowUpOfficers() {
  return getDb()
    .select({id: schema.user.id, name: schema.user.name, designation: schema.user.designation})
    .from(schema.user)
    .where(and(eq(schema.user.role, 'DISTRICT_CSR_NODAL_OFFICER'), eq(schema.user.isActive, true)))
    .orderBy(schema.user.name);
}

/** Refuses to bring back a record of a company that was deleted, and keeps the others from being deleted meanwhile. */
async function assertOrganizationsListed(tx: Tx, ids: string[]) {
  const orgs = await tx.select({name: schema.organization.legalName, deletedAt: schema.organization.deletedAt}).from(schema.organization).where(inArray(schema.organization.id, ids)).for('share');
  const gone = orgs.find((o) => o.deletedAt);
  if (gone) throw new UserFacingError(`${gone.name} was deleted from the list. Add it again and make a new record.`);
}

/** Loads an interest that is about to be changed. Throws when its project is frozen. */
async function loadInterest(id: string) {
  const [i] = await getDb().select().from(schema.partnerInterest).where(eq(schema.partnerInterest.id, id));
  if (!i) throw new UserFacingError('Interest record not found.');
  await assertNotFrozen('project', i.projectId);
  return i;
}

export async function assignInterest(actor: Actor, id: string, assignedUserId: string, nextAction?: string | null, nextActionDue?: string | null) {
  if (!can(actor.role, 'interest.manage')) throw new ForbiddenError();
  const i = await loadInterest(id);
  const [officer] = await getDb().select().from(schema.user).where(eq(schema.user.id, assignedUserId));
  if (!officer || officer.role !== 'DISTRICT_CSR_NODAL_OFFICER' || !officer.isActive) throw new UserFacingError('Choose an active district officer.');
  await withTransaction(async (tx) => {
    await tx
      .update(schema.partnerInterest)
      .set({assignedUserId, nextAction: nextAction ?? i.nextAction, nextActionDue: nextActionDue ?? i.nextActionDue, status: i.status === 'NEW' ? 'ACKNOWLEDGED' : i.status})
      .where(eq(schema.partnerInterest.id, id));
    await tx.insert(schema.interestActivity).values({interestId: id, activityType: 'STATUS', occurredOn: todayIST(), summary: `Follow-up assigned to ${officer.name}.`, nextAction: nextAction ?? null, actorUserId: actor.id});
    await audit(actor, {action: 'interest.assign', targetType: 'partner_interest', targetId: id, summary: `Assigned to ${officer.name}`, before: {assignedUserId: i.assignedUserId}, after: {assignedUserId}}, tx);
  });
  if (assignedUserId !== actor.id) {
    await notifyUsers([assignedUserId], {event: 'INTEREST_UPDATED', title: 'Partner interest assigned to you', body: nextAction ?? undefined, href: `/admin/partner-interests/${id}`});
  }
}

export async function logInterestActivity(
  actor: Actor,
  id: string,
  input: {activityType: 'MEETING' | 'CALL' | 'NOTE' | 'SITE_VISIT'; occurredOn: string; participants?: string | null; summary: string; nextAction?: string | null; nextActionDue?: string | null},
) {
  if (!can(actor.role, 'interest.manage')) throw new ForbiddenError();
  const i = await loadInterest(id);
  await withTransaction(async (tx) => {
    await tx.insert(schema.interestActivity).values({
      interestId: id,
      activityType: input.activityType,
      occurredOn: input.occurredOn,
      participants: input.participants ?? null,
      summary: input.summary,
      nextAction: input.nextAction ?? null,
      actorUserId: actor.id,
    });
    const patch: Partial<typeof schema.partnerInterest.$inferInsert> = {};
    if (input.nextAction != null) patch.nextAction = input.nextAction;
    if (input.nextActionDue != null) patch.nextActionDue = input.nextActionDue;
    if (input.activityType === 'MEETING' && (i.status === 'NEW' || i.status === 'ACKNOWLEDGED')) patch.status = 'MEETING_SCHEDULED';
    if (Object.keys(patch).length) await tx.update(schema.partnerInterest).set(patch).where(eq(schema.partnerInterest.id, id));
    await audit(actor, {action: 'interest.activity', targetType: 'partner_interest', targetId: id, summary: `${input.activityType.toLowerCase()} on ${input.occurredOn}`}, tx);
  });
  await notifyRoles(['CORPORATE_USER', 'IMPLEMENTING_AGENCY_USER'], {event: 'INTEREST_UPDATED', title: 'District team updated your expression of interest', body: input.nextAction ?? undefined}, {organizationId: i.organizationId});
}

const INTEREST_FLOW: Record<InterestStatus, InterestStatus[]> = {
  NEW: ['ACKNOWLEDGED', 'MEETING_SCHEDULED', 'CLOSED'],
  ACKNOWLEDGED: ['MEETING_SCHEDULED', 'DUE_DILIGENCE', 'CLOSED'],
  MEETING_SCHEDULED: ['DUE_DILIGENCE', 'ACKNOWLEDGED', 'CLOSED'],
  DUE_DILIGENCE: ['MEETING_SCHEDULED', 'CLOSED'],
  CONVERTED: [],
  CLOSED: ['ACKNOWLEDGED'],
};
export const nextInterestStatuses = (s: InterestStatus) => INTEREST_FLOW[s];

/** Status changes by the district team. CONVERTED is set only when a partnership record is created. */
export async function setInterestStatus(actor: Actor, id: string, status: InterestStatus, note: string) {
  if (!can(actor.role, 'interest.manage')) throw new ForbiddenError();
  const i = await loadInterest(id);
  if (status === 'CONVERTED') throw new UserFacingError('An interest is marked converted automatically when its partnership record is created.');
  if (!INTEREST_FLOW[i.status].includes(status)) throw new UserFacingError(`Cannot move from ${i.status.toLowerCase()} to ${status.toLowerCase()}.`);
  if (status === 'CLOSED' && !note.trim()) throw new UserFacingError('Give a reason for closing this interest.');
  await withTransaction(async (tx) => {
    if (i.status === 'CLOSED') await assertOrganizationsListed(tx, [i.organizationId]);
    await tx.update(schema.partnerInterest).set({status}).where(eq(schema.partnerInterest.id, id));
    await tx.insert(schema.interestActivity).values({interestId: id, activityType: 'STATUS', occurredOn: todayIST(), summary: `Status ${i.status} → ${status}${note.trim() ? `: ${note.trim()}` : ''}`, actorUserId: actor.id});
    await audit(actor, {action: 'interest.status', targetType: 'partner_interest', targetId: id, summary: `${i.status} → ${status}`, before: {status: i.status}, after: {status, note}}, tx);
  });
  await notifyRoles(['CORPORATE_USER', 'IMPLEMENTING_AGENCY_USER'], {event: 'INTEREST_UPDATED', title: `Expression of interest: ${status.replace(/_/g, ' ').toLowerCase()}`, body: note || undefined}, {organizationId: i.organizationId});

  // First real engagement on a published project moves it to INTEREST_RECEIVED (if the workflow allows).
  await maybeMarkInterestReceived(actor, i.projectId);
}

export async function maybeMarkInterestReceived(actor: Actor, projectId: string) {
  const p = await getProjectById(projectId);
  if (!p || p.status !== 'PUBLISHED') return;
  const ctx = await buildTransitionContext(actor, p);
  if (!availableTransitions(p.status, ctx).some((t) => t.key === 'mark_interest_received' && !t.blockedReason)) return;
  try {
    await transitionProject(actor, projectId, 'mark_interest_received', {reason: 'Expression of interest recorded by a partner organization.'});
  } catch (err) {
    log.warn('interest.auto_transition_skipped', {projectId, error: err instanceof Error ? err.message : String(err)});
  }
}

/* ───────────── Partnerships ───────────── */

export async function listPartnerships() {
  const db = getDb();
  const rows = await db
    .select({
      id: schema.partnership.id,
      status: schema.partnership.status,
      agreementReference: schema.partnership.agreementReference,
      effectiveDate: schema.partnership.effectiveDate,
      endDate: schema.partnership.endDate,
      reportingSchedule: schema.partnership.reportingSchedule,
      isDemo: schema.partnership.isDemo,
      createdAt: schema.partnership.createdAt,
      projectId: schema.project.id,
      projectTitle: schema.project.title,
      projectRef: schema.project.referenceNumber,
      projectStatus: schema.project.status,
      sector: schema.project.sector,
      blockName: schema.administrativeUnit.name,
    })
    .from(schema.partnership)
    .innerJoin(schema.project, eq(schema.project.id, schema.partnership.projectId))
    .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, schema.project.blockId))
    .where(isNull(schema.project.deletedAt))
    .orderBy(desc(schema.partnership.effectiveDate));
  const ids = rows.map((r) => r.id);
  const parties = ids.length
    ? await db
        .select({partnershipId: schema.partnershipParty.partnershipId, partyRole: schema.partnershipParty.partyRole, orgId: schema.organization.id, orgName: schema.organization.legalName})
        .from(schema.partnershipParty)
        .innerJoin(schema.organization, eq(schema.organization.id, schema.partnershipParty.organizationId))
        .where(inArray(schema.partnershipParty.partnershipId, ids))
    : [];
  const commitments = ids.length
    ? await db
        .select({projectId: schema.financialReport.projectId, csrCommitment: schema.financialReport.csrCommitment})
        .from(schema.financialReport)
        .where(inArray(schema.financialReport.projectId, rows.map((r) => r.projectId)))
    : [];
  return rows.map((r) => ({
    ...r,
    parties: parties.filter((p) => p.partnershipId === r.id),
    documentedCommitment: commitments.filter((c) => c.projectId === r.projectId).reduce((m, c) => Math.max(m, Number(c.csrCommitment ?? 0)), 0),
  }));
}
export type PartnershipListRow = Awaited<ReturnType<typeof listPartnerships>>[number];

export async function getPartnershipDetail(id: string) {
  const row = (await listPartnerships()).find((r) => r.id === id);
  if (!row) return null;
  const db = getDb();
  const [[extra], milestones] = await Promise.all([
    db
      .select({responsibilities: schema.partnership.responsibilities, updatedAt: schema.partnership.updatedAt, interestId: schema.partnership.interestId, recordedByName: schema.user.name})
      .from(schema.partnership)
      .leftJoin(schema.user, eq(schema.user.id, schema.partnership.recordedBy))
      .where(eq(schema.partnership.id, id)),
    db.select().from(schema.milestone).where(eq(schema.milestone.projectId, row.projectId)).orderBy(asc(schema.milestone.sortOrder)),
  ]);
  return {...row, ...extra, milestones};
}

/** Stages at which a project can take a partner: published and later, but not closed or archived. */
export const PARTNERSHIP_STAGES = ['PUBLISHED', 'INTEREST_RECEIVED', 'PARTNERSHIP_IN_PROGRESS', 'PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION', 'DELAYED'] as const;

export async function listPartnershipEligibleProjects() {
  return getDb()
    .select({id: schema.project.id, title: schema.project.title, ref: schema.project.referenceNumber, status: schema.project.status})
    .from(schema.project)
    .where(and(isNull(schema.project.deletedAt), inArray(schema.project.status, [...PARTNERSHIP_STAGES]), not(projectIsFrozen)))
    .orderBy(schema.project.referenceNumber);
}

export async function listActiveOrganizations() {
  return getDb()
    .select({id: schema.organization.id, name: schema.organization.legalName, kind: schema.organization.kind, verificationStatus: schema.organization.verificationStatus})
    .from(schema.organization)
    .where(and(ne(schema.organization.verificationStatus, 'REJECTED'), isNull(schema.organization.deletedAt)))
    .orderBy(schema.organization.legalName);
}

export interface CreatePartnershipInput {
  projectId: string;
  interestId?: string | null;
  agreementReference: string;
  effectiveDate: string;
  endDate?: string | null;
  responsibilities?: string | null;
  reportingSchedule: 'MONTHLY' | 'QUARTERLY' | 'HALF_YEARLY' | 'ANNUAL';
  status: 'DRAFT' | 'ACTIVE';
  funderOrganizationIds: string[];
  agencyOrganizationIds: string[];
  /** Also move the project along the lifecycle when the workflow allows it. */
  advanceProject: boolean;
}

/**
 * Records a partnership agreement. This documents an arrangement the parties have made outside the portal —
 * it does not create, hold or move any funds.
 */
export async function createPartnership(actor: Actor, input: CreatePartnershipInput) {
  if (!can(actor.role, 'partnership.manage')) throw new ForbiddenError();
  const p = await getWritableProject(input.projectId);
  if (!p) throw new UserFacingError('Project not found.');
  if (input.funderOrganizationIds.length === 0) throw new UserFacingError('Add at least one CSR funding organization.');
  if (input.endDate && input.endDate < input.effectiveDate) throw new UserFacingError('The end date must be after the effective date.');
  const orgIds = [...new Set([...input.funderOrganizationIds, ...input.agencyOrganizationIds])];
  const orgs = await getDb().select().from(schema.organization).where(and(inArray(schema.organization.id, orgIds), isNull(schema.organization.deletedAt)));
  if (orgs.length !== orgIds.length) throw new UserFacingError('One of the selected organizations was not found.');
  for (const id of input.agencyOrganizationIds) {
    if (orgs.find((o) => o.id === id)?.kind !== 'IMPLEMENTING_AGENCY') throw new UserFacingError('Implementing parties must be implementing-agency organizations.');
  }
  if (input.interestId) {
    const i = await loadInterest(input.interestId);
    if (i.projectId !== p.id) throw new UserFacingError('The selected interest belongs to a different project.');
  }

  const id = crypto.randomUUID();
  await withTransaction(async (tx) => {
    await assertOrganizationsListed(tx, orgIds);
    await tx.insert(schema.partnership).values({
      id,
      projectId: p.id,
      interestId: input.interestId ?? null,
      agreementReference: input.agreementReference,
      effectiveDate: input.effectiveDate,
      endDate: input.endDate ?? null,
      responsibilities: input.responsibilities ?? null,
      reportingSchedule: input.reportingSchedule,
      status: input.status,
      recordedBy: actor.id,
    });
    await tx.insert(schema.partnershipParty).values([
      ...input.funderOrganizationIds.map((organizationId) => ({partnershipId: id, organizationId, partyRole: 'CSR_FUNDER'})),
      ...input.agencyOrganizationIds.filter((x) => !input.funderOrganizationIds.includes(x)).map((organizationId) => ({partnershipId: id, organizationId, partyRole: 'IMPLEMENTING_AGENCY'})),
    ]);
    if (input.interestId) {
      await tx.update(schema.partnerInterest).set({status: 'CONVERTED', nextAction: null, nextActionDue: null}).where(eq(schema.partnerInterest.id, input.interestId));
      await tx.insert(schema.interestActivity).values({interestId: input.interestId, activityType: 'STATUS', occurredOn: todayIST(), summary: `Converted to partnership record ${input.agreementReference}.`, actorUserId: actor.id});
    }
    await audit(actor, {action: 'partnership.create', targetType: 'partnership', targetId: id, summary: `${p.referenceNumber}: ${input.agreementReference} (${input.status})`, after: {...input}}, tx);
  });

  // Lifecycle: project status moves only through the workflow, and only if allowed right now.
  const advanced: string[] = [];
  if (input.advanceProject) {
    for (const key of ['start_partnership', 'formalize_partnership'] as const) {
      const cur = await getProjectById(p.id);
      if (!cur) break;
      const ctx = await buildTransitionContext(actor, cur);
      const t = availableTransitions(cur.status, ctx).find((x) => x.key === key);
      if (!t || t.blockedReason) continue;
      if (key === 'formalize_partnership' && input.status !== 'ACTIVE') continue;
      try {
        await transitionProject(actor, p.id, key, {reason: `Partnership record ${input.agreementReference} recorded.`, reference: input.agreementReference});
        advanced.push(t.label);
      } catch (err) {
        log.warn('partnership.auto_transition_skipped', {projectId: p.id, key, error: err instanceof Error ? err.message : String(err)});
      }
    }
  }

  const partyOrgIds = orgIds;
  for (const orgId of partyOrgIds) {
    await notifyRoles(['CORPORATE_USER', 'IMPLEMENTING_AGENCY_USER'], {event: 'PARTNERSHIP_RECORDED', title: `Partnership recorded: ${p.referenceNumber} · ${p.title}`, body: `Agreement reference ${input.agreementReference}.`}, {organizationId: orgId});
  }
  await notifyRoles(['DEPARTMENT_SUBMITTER', 'DEPARTMENT_REVIEWER'], {event: 'PARTNERSHIP_RECORDED', title: `Partnership recorded: ${p.referenceNumber} · ${p.title}`, href: `/department/projects/${p.id}`}, {departmentId: p.departmentId});
  return {id, advanced};
}

export async function updatePartnershipStatus(actor: Actor, id: string, status: PartnershipStatus, reason: string) {
  if (!can(actor.role, 'partnership.manage')) throw new ForbiddenError();
  const [ps] = await getDb().select().from(schema.partnership).where(eq(schema.partnership.id, id));
  if (!ps) throw new UserFacingError('Partnership not found.');
  await assertNotFrozen('project', ps.projectId);
  const allowed: Record<PartnershipStatus, PartnershipStatus[]> = {DRAFT: ['ACTIVE', 'TERMINATED'], ACTIVE: ['COMPLETED', 'TERMINATED'], COMPLETED: ['ACTIVE'], TERMINATED: ['ACTIVE']};
  if (!allowed[ps.status].includes(status)) throw new UserFacingError(`Cannot move a ${ps.status.toLowerCase()} partnership to ${status.toLowerCase()}.`);
  const isReopened = ps.status === 'COMPLETED' || ps.status === 'TERMINATED';
  if ((status === 'TERMINATED' || isReopened) && !reason.trim()) throw new UserFacingError(isReopened ? 'Give a reason for opening it again.' : 'Give a reason for termination.');
  await withTransaction(async (tx) => {
    if (isReopened) {
      const parties = await tx.select({id: schema.partnershipParty.organizationId}).from(schema.partnershipParty).where(eq(schema.partnershipParty.partnershipId, id));
      if (parties.length) await assertOrganizationsListed(tx, parties.map((p) => p.id));
    }
    await tx.update(schema.partnership).set({status}).where(eq(schema.partnership.id, id));
    await audit(actor, {action: 'partnership.status', targetType: 'partnership', targetId: id, summary: `${ps.agreementReference}: ${ps.status} → ${status}`, before: {status: ps.status}, after: {status, reason}}, tx);
  });
}
