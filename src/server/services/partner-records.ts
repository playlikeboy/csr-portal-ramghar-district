import 'server-only';
import {and, desc, eq, inArray, isNull, ne, notInArray, or} from 'drizzle-orm';
import {todayIST} from '@/lib/format';
import {diffRecord} from '@/lib/record-diff';
import {UserFacingError} from '../action';
import {audit} from '../audit';
import type {Actor} from '../authz';
import {schema, withTransaction, type Tx} from '../db';
import {assertPermission} from '../rbac';
import {assertProjectOpen} from './freeze';
import {maybeMarkInterestReceived, PARTNERSHIP_STAGES} from './partnerships';

/* The nodal officer's own entries: interests taken by phone or letter, and corrections to interests and partnerships. */

const STALE = 'Someone changed this record after you opened it. Reload the page, then make your change again.';

/* ───────────── Interests ───────────── */

export interface InterestTerms {
  interestScope: string;
  proposedSupport: string | null;
  indicativeAmount: string | null;
  nextAction: string | null;
  nextActionDue: string | null;
}

/** The person at the company to call: its named contact, else any of its logins. Null when it has no login. */
async function companyLogin(tx: Tx, organizationId: string): Promise<string | null> {
  const [member] = await tx
    .select({userId: schema.organizationMember.userId})
    .from(schema.organizationMember)
    .innerJoin(schema.user, eq(schema.user.id, schema.organizationMember.userId))
    .where(and(eq(schema.organizationMember.organizationId, organizationId), eq(schema.user.isActive, true)))
    .orderBy(desc(schema.organizationMember.isAuthorizedContact))
    .limit(1);
  return member?.userId ?? null;
}

export async function addInterest(actor: Actor, input: InterestTerms & {projectId: string; organizationId: string}): Promise<{id: string}> {
  assertPermission(actor.role, 'interest.manage');
  const added = await withTransaction(async (tx) => {
    await assertProjectOpen(tx, input.projectId);
    const [project] = await tx.select({status: schema.project.status, ref: schema.project.referenceNumber}).from(schema.project).where(eq(schema.project.id, input.projectId));
    if (!PARTNERSHIP_STAGES.some((s) => s === project.status)) throw new UserFacingError('This project does not take new partners at its present stage.');
    // Locked, so that two entries at the same moment cannot both find no open interest.
    const [org] = await tx
      .select({name: schema.organization.legalName})
      .from(schema.organization)
      .where(and(eq(schema.organization.id, input.organizationId), isNull(schema.organization.deletedAt)))
      .for('update');
    if (!org) throw new UserFacingError('Choose a company from the list.');
    const [open] = await tx
      .select({id: schema.partnerInterest.id})
      .from(schema.partnerInterest)
      .where(and(eq(schema.partnerInterest.projectId, input.projectId), eq(schema.partnerInterest.organizationId, input.organizationId), notInArray(schema.partnerInterest.status, ['CONVERTED', 'CLOSED'])));
    if (open) throw new UserFacingError(`${org.name} already has an open interest in this project.`);

    const {projectId, organizationId, ...terms} = input;
    const [row] = await tx
      .insert(schema.partnerInterest)
      .values({...terms, projectId, organizationId, contactUserId: (await companyLogin(tx, organizationId)) ?? actor.id, assignedUserId: actor.id, status: 'ACKNOWLEDGED'})
      .returning({id: schema.partnerInterest.id});
    await tx.insert(schema.interestActivity).values({interestId: row.id, activityType: 'STATUS', occurredOn: todayIST(), summary: `Interest recorded by ${actor.name}.`, nextAction: input.nextAction, actorUserId: actor.id});
    await audit(actor, {action: 'interest.create', targetType: 'partner_interest', targetId: row.id, summary: `${org.name} → ${project.ref}, recorded by the district office`, after: input}, tx);
    return row;
  });
  await maybeMarkInterestReceived(actor, input.projectId);
  return added;
}

async function lockInterest(tx: Tx, id: string) {
  const [interest] = await tx.select().from(schema.partnerInterest).where(eq(schema.partnerInterest.id, id)).for('update');
  if (!interest) throw new UserFacingError('This interest is no longer in the list. Refresh the page.');
  await assertProjectOpen(tx, interest.projectId);
  return interest;
}

export async function editInterest(actor: Actor, id: string, loadedAt: string, terms: InterestTerms): Promise<void> {
  assertPermission(actor.role, 'interest.manage');
  await withTransaction(async (tx) => {
    const interest = await lockInterest(tx, id);
    if (interest.updatedAt.toISOString() !== loadedAt) throw new UserFacingError(STALE);
    const changes = diffRecord(interest, {...terms});
    if (changes.fields.length === 0) return;
    await tx.update(schema.partnerInterest).set(terms).where(eq(schema.partnerInterest.id, id));
    await audit(actor, {action: 'interest.edit', targetType: 'partner_interest', targetId: id, summary: `${changes.fields.length} field(s) edited`, before: changes.before, after: changes.after}, tx);
  });
}

export async function deleteInterest(actor: Actor, id: string, reason: string): Promise<void> {
  assertPermission(actor.role, 'interest.manage');
  await withTransaction(async (tx) => {
    const interest = await lockInterest(tx, id);
    const [agreement] = await tx.select({ref: schema.partnership.agreementReference}).from(schema.partnership).where(eq(schema.partnership.interestId, id));
    if (agreement) throw new UserFacingError(`Partnership ${agreement.ref} came from this interest. Delete that partnership first.`);
    const activities = await tx.delete(schema.interestActivity).where(eq(schema.interestActivity.interestId, id)).returning();
    await tx.delete(schema.partnerInterest).where(eq(schema.partnerInterest.id, id));
    await audit(actor, {action: 'interest.delete', targetType: 'partner_interest', targetId: id, summary: `Interest deleted. ${reason}`, before: {...interest, activities}, after: {reason}}, tx);
  });
}

/* ───────────── Partnerships ───────────── */

export interface PartnershipTerms {
  agreementReference: string;
  effectiveDate: string;
  endDate: string | null;
  responsibilities: string | null;
  reportingSchedule: string;
}

async function lockPartnership(tx: Tx, id: string) {
  const [partnership] = await tx.select().from(schema.partnership).where(eq(schema.partnership.id, id)).for('update');
  if (!partnership) throw new UserFacingError('This partnership is no longer in the list. Refresh the page.');
  await assertProjectOpen(tx, partnership.projectId);
  const parties = await tx
    .select({id: schema.organization.id, name: schema.organization.legalName, role: schema.partnershipParty.partyRole})
    .from(schema.partnershipParty)
    .innerJoin(schema.organization, eq(schema.organization.id, schema.partnershipParty.organizationId))
    .where(eq(schema.partnershipParty.partnershipId, id));
  return {partnership, parties};
}

const namesOf = (parties: Array<{name: string; role: string}>) =>
  parties
    .map((p) => `${p.name} (${p.role === 'CSR_FUNDER' ? 'funder' : 'agency'})`)
    .sort()
    .join(', ');

export async function editPartnership(actor: Actor, id: string, loadedAt: string, terms: PartnershipTerms, funderIds: string[], agencyIds: string[]): Promise<void> {
  assertPermission(actor.role, 'partnership.manage');
  if (terms.endDate && terms.endDate < terms.effectiveDate) throw new UserFacingError('The end date must be after the start date.');
  await withTransaction(async (tx) => {
    const {partnership, parties} = await lockPartnership(tx, id);
    if (partnership.updatedAt.toISOString() !== loadedAt) throw new UserFacingError(STALE);

    const wanted = [...new Set([...funderIds, ...agencyIds])];
    // A party that was deleted later may stay on an old agreement, but cannot be put on one.
    const orgs = await tx
      .select({id: schema.organization.id, name: schema.organization.legalName, kind: schema.organization.kind})
      .from(schema.organization)
      .where(and(inArray(schema.organization.id, wanted), parties.length ? or(isNull(schema.organization.deletedAt), inArray(schema.organization.id, parties.map((p) => p.id))) : isNull(schema.organization.deletedAt)))
      .for('share');
    if (orgs.length !== wanted.length) throw new UserFacingError('One of the selected organizations was not found.');
    if (orgs.some((o) => agencyIds.includes(o.id) && o.kind !== 'IMPLEMENTING_AGENCY')) throw new UserFacingError('Choose the implementing agency from the agencies list.');
    const next = orgs.map((o) => ({id: o.id, name: o.name, role: funderIds.includes(o.id) ? 'CSR_FUNDER' : 'IMPLEMENTING_AGENCY'}));

    const changes = diffRecord({...partnership, parties: namesOf(parties)}, {...terms, parties: namesOf(next)});
    if (changes.fields.length === 0) return;
    await tx.update(schema.partnership).set({...terms, updatedAt: new Date()}).where(eq(schema.partnership.id, id));
    await tx.delete(schema.partnershipParty).where(eq(schema.partnershipParty.partnershipId, id));
    await tx.insert(schema.partnershipParty).values(next.map((o) => ({partnershipId: id, organizationId: o.id, partyRole: o.role})));
    await audit(actor, {action: 'partnership.edit', targetType: 'partnership', targetId: id, summary: `${terms.agreementReference}: ${changes.fields.length} field(s) edited`, before: changes.before, after: changes.after}, tx);
  });
}

/** A project that waited only on this agreement goes back to the stage before it, as no workflow step leads back. */
async function stepBackProject(tx: Tx, actor: Actor, projectId: string, reason: string) {
  const [project] = await tx.select({status: schema.project.status, isDirect: schema.project.isHistorical}).from(schema.project).where(eq(schema.project.id, projectId)).for('update');
  if (project.isDirect || (project.status !== 'PARTNERSHIP_IN_PROGRESS' && project.status !== 'PARTNERSHIP_FORMALIZED')) return;
  const [other] = await tx
    .select({id: schema.partnership.id})
    .from(schema.partnership)
    .where(and(eq(schema.partnership.projectId, projectId), ne(schema.partnership.status, 'TERMINATED')))
    .limit(1);
  if (other) return;
  const [interest] = await tx
    .select({id: schema.partnerInterest.id})
    .from(schema.partnerInterest)
    .where(and(eq(schema.partnerInterest.projectId, projectId), ne(schema.partnerInterest.status, 'CLOSED')))
    .limit(1);
  const status = interest ? 'INTEREST_RECEIVED' : 'PUBLISHED';
  await tx.update(schema.project).set({status}).where(eq(schema.project.id, projectId));
  await tx.insert(schema.projectStatusHistory).values({projectId, fromStatus: project.status, toStatus: status, actorUserId: actor.id, actorRole: actor.role, reason: `Partnership record deleted: ${reason}`});
}

/** Removes a partnership record. The interest it came from opens again; the project's money stays as it is. */
export async function deletePartnership(actor: Actor, id: string, reason: string): Promise<void> {
  assertPermission(actor.role, 'partnership.manage');
  await withTransaction(async (tx) => {
    const {partnership, parties} = await lockPartnership(tx, id);
    await tx.delete(schema.partnership).where(eq(schema.partnership.id, id));
    if (partnership.interestId) {
      await tx.update(schema.partnerInterest).set({status: 'DUE_DILIGENCE'}).where(eq(schema.partnerInterest.id, partnership.interestId));
      await tx.insert(schema.interestActivity).values({interestId: partnership.interestId, activityType: 'STATUS', occurredOn: todayIST(), summary: `Partnership record ${partnership.agreementReference} was deleted: ${reason}`, actorUserId: actor.id});
    }
    await stepBackProject(tx, actor, partnership.projectId, reason);
    await audit(actor, {action: 'partnership.delete', targetType: 'partnership', targetId: id, summary: `${partnership.agreementReference} deleted. ${reason}`, before: {...partnership, parties: namesOf(parties)}, after: {reason}}, tx);
  });
}
