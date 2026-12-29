import 'server-only';
import {and, eq, inArray, isNull, ne, or, sql} from 'drizzle-orm';
import {diffRecord} from '@/lib/record-diff';
import {UserFacingError} from '../action';
import {audit} from '../audit';
import type {Actor} from '../authz';
import {getDb, schema, withTransaction, type Tx} from '../db';
import type {OrganizationRecord} from '../organization-input';
import {assertPermission} from '../rbac';

/* Companies and implementing agencies, kept by the district office: add, correct and delete. */

const REFS_SHOWN = 3;
const OPEN_INTEREST = ['NEW', 'ACKNOWLEDGED', 'MEETING_SCHEDULED', 'DUE_DILIGENCE'] as const;
const VERIFIED_BY_OFFICE = 'Checked by the District CSR Cell when the record was added.';

async function assertKnownBlocks(names: string[]) {
  if (names.length === 0) return;
  const blocks = await getDb().select({name: schema.administrativeUnit.name}).from(schema.administrativeUnit).where(eq(schema.administrativeUnit.unitType, 'BLOCK'));
  const known = new Set(blocks.map((b) => b.name));
  if (names.some((name) => !known.has(name))) throw new UserFacingError('Choose blocks from the list.');
}

/** The same company twice would split its money and projects over two records. */
async function assertNotListed(tx: Tx, d: OrganizationRecord) {
  const org = schema.organization;
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext('organization.name'))`);
  const sameName = sql`lower(${org.legalName}) = ${d.legalName.toLowerCase()}`;
  const [twin] = await tx
    .select({legalName: org.legalName, cin: org.cin})
    .from(org)
    .where(and(eq(org.kind, d.kind), isNull(org.deletedAt), d.id ? ne(org.id, d.id) : undefined, d.cin ? or(sameName, eq(org.cin, d.cin)) : sameName))
    .limit(1);
  if (!twin) return;
  if (twin.legalName.toLowerCase() === d.legalName.toLowerCase()) throw new UserFacingError(`${twin.legalName} is already in the list.`);
  throw new UserFacingError(`${twin.legalName} already uses this CIN.`);
}

async function lockOrganization(tx: Tx, id: string) {
  const [org] = await tx
    .select()
    .from(schema.organization)
    .where(and(eq(schema.organization.id, id), isNull(schema.organization.deletedAt)))
    .for('update');
  if (!org) throw new UserFacingError('This organisation is no longer in the list. Refresh the page.');
  return org;
}

/** Lists become text, so that the audit trail reports them only when they really changed. */
const readable = <T extends {sectorsOfInterest: string[]; blockPreferences: string[]}>(o: T) => ({
  ...o,
  sectorsOfInterest: o.sectorsOfInterest.join(', '),
  blockPreferences: o.blockPreferences.join(', '),
});

/** Adds an organisation, or saves a correction to one. */
export async function saveOrganization(actor: Actor, input: OrganizationRecord): Promise<{id: string}> {
  assertPermission(actor.role, 'org.manage');
  await assertKnownBlocks(input.blockPreferences);
  const {id, kind, loadedAt, isVerified, ...fields} = input;
  return withTransaction(async (tx) => {
    const org = id ? await lockOrganization(tx, id) : null;
    if (org && org.kind !== kind) throw new UserFacingError('This organisation is in the other list.');
    if (org && org.updatedAt.toISOString() !== loadedAt) throw new UserFacingError('Someone changed this record after you opened it. Reload the page, then make your change again.');
    // Names that were alike before this check existed must not block other corrections.
    if (!org || org.legalName !== fields.legalName || org.cin !== fields.cin) await assertNotListed(tx, input);

    if (org) {
      const changes = diffRecord(readable(org), readable(fields));
      if (changes.fields.length === 0) return {id: org.id};
      await tx.update(schema.organization).set(fields).where(eq(schema.organization.id, org.id));
      await audit(actor, {action: 'organization.edit', targetType: 'organization', targetId: org.id, summary: `${fields.legalName}: ${changes.fields.length} field(s) edited`, before: changes.before, after: changes.after}, tx);
      return {id: org.id};
    }

    const checked = isVerified ? {verificationStatus: 'VERIFIED' as const, verificationSource: VERIFIED_BY_OFFICE, verifiedAt: new Date(), verifiedBy: actor.id} : {};
    const [added] = await tx
      .insert(schema.organization)
      .values({...fields, kind, ...checked})
      .returning({id: schema.organization.id});
    await audit(actor, {action: 'organization.create', targetType: 'organization', targetId: added.id, summary: `${fields.legalName} added${isVerified ? ' and marked verified' : ''}`, after: input}, tx);
    return {id: added.id};
  });
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Records that need the organisation, in words for the officer. Empty when it is safe to delete. */
async function recordsInUse(tx: Tx, id: string): Promise<string[]> {
  const live = isNull(schema.project.deletedAt);
  const ref = {ref: schema.project.referenceNumber};
  // One after the other: a transaction has a single connection.
  const asPartner = await tx
    .select(ref)
    .from(schema.partnershipParty)
    .innerJoin(schema.partnership, eq(schema.partnership.id, schema.partnershipParty.partnershipId))
    .innerJoin(schema.project, eq(schema.project.id, schema.partnership.projectId))
    .where(and(eq(schema.partnershipParty.organizationId, id), ne(schema.partnership.status, 'TERMINATED'), live));
  const inReports = await tx
    .select(ref)
    .from(schema.financialReport)
    .innerJoin(schema.project, eq(schema.project.id, schema.financialReport.projectId))
    .where(and(eq(schema.financialReport.organizationId, id), live));
  const inMilestones = await tx
    .select(ref)
    .from(schema.milestone)
    .innerJoin(schema.project, eq(schema.project.id, schema.milestone.projectId))
    .where(and(eq(schema.milestone.ownerOrganizationId, id), live));
  const interests = await tx
    .select({id: schema.partnerInterest.id})
    .from(schema.partnerInterest)
    .innerJoin(schema.project, eq(schema.project.id, schema.partnerInterest.projectId))
    .where(and(eq(schema.partnerInterest.organizationId, id), inArray(schema.partnerInterest.status, [...OPEN_INTEREST]), live));
  const transfers = await tx
    .select({id: schema.csrFundSubmission.id})
    .from(schema.csrFundSubmission)
    .where(and(eq(schema.csrFundSubmission.organizationId, id), eq(schema.csrFundSubmission.status, 'PENDING')));
  const entries = await tx.select({id: schema.csrFundEntry.id}).from(schema.csrFundEntry).where(eq(schema.csrFundEntry.organizationId, id));
  const refs = [...new Set([...asPartner, ...inReports, ...inMilestones].map((r) => r.ref))].sort();
  const shown = refs.slice(0, REFS_SHOWN).join(', ') + (refs.length > REFS_SHOWN ? ` and ${refs.length - REFS_SHOWN} more` : '');
  return [
    refs.length ? `${plural(refs.length, 'project')} (${shown})` : '',
    interests.length ? plural(interests.length, 'open interest') : '',
    transfers.length ? `${plural(transfers.length, 'fund transfer')} waiting for approval` : '',
    entries.length ? `${plural(entries.length, 'entry', 'entries')} in the CSR fund` : '',
  ].filter(Boolean);
}

/** Hides an organisation everywhere and closes its logins. The row stays, so old records keep its name. */
export async function deleteOrganization(actor: Actor, id: string, reason: string): Promise<void> {
  assertPermission(actor.role, 'org.manage');
  await withTransaction(async (tx) => {
    const org = await lockOrganization(tx, id);
    const inUse = await recordsInUse(tx, id);
    if (inUse.length) throw new UserFacingError(`${org.legalName} still has ${inUse.join(', ')}. Remove or change those first.`);
    const closed = await tx
      .update(schema.user)
      .set({isActive: false})
      .where(and(eq(schema.user.organizationId, id), eq(schema.user.isActive, true)))
      .returning({id: schema.user.id, email: schema.user.email});
    if (closed.length) await tx.delete(schema.session).where(inArray(schema.session.userId, closed.map((u) => u.id)));
    await tx.update(schema.organization).set({deletedAt: new Date()}).where(eq(schema.organization.id, id));
    await audit(actor, {action: 'organization.delete', targetType: 'organization', targetId: id, summary: `${org.legalName} deleted. ${reason}`, before: org, after: {reason, closedLogins: closed.map((u) => u.email)}}, tx);
  });
}
