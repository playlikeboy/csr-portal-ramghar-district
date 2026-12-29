import 'server-only';
import {and, asc, desc, eq, inArray, isNull, ne} from 'drizzle-orm';
import {NO_FINANCE, latestFinanceByProject, withLedgerReleases} from '@/lib/latest-finance';
import {DIRECT_RELEASE, RELEASE_TYPES} from '@/lib/fund-labels';
import {diffRecord} from '@/lib/record-diff';
import {UserFacingError} from '../action';
import {audit} from '../audit';
import type {Actor} from '../authz';
import {getDb, schema, withTransaction, type Tx} from '../db';
import type {ProjectStatus} from '../db/schema';
import type {DirectProject, DirectProjectUpdate} from '../direct-project-input';
import {assertPermission} from '../rbac';
import {bucketForStatus, type MasterRegisterBucket} from '../sanction-stage';
import {listActiveDepartments, listBlocks} from './department';
import {lockDirectLedger, releasedInLedger, settleDirectRelease} from './direct-release';
import {getFreeze, projectIsFrozen} from './freeze';
import {getLastReleaseDates, getLedgerReleases} from './ledger-releases';
import {lockWritableProject, type ProjectRef} from './project-admin';
import {uniqueSlug} from './projects';

/*
 * Projects a district officer adds in one step, past or current. They skip the approval route: the officer's
 * entry is the approval. `project.is_historical` marks them, and their released money is debited from the fund.
 */

const STATUS_OF: Record<MasterRegisterBucket, ProjectStatus> = {
  SANCTIONED_NOT_STARTED: 'PARTNERSHIP_FORMALIZED',
  IN_PROGRESS: 'IMPLEMENTATION',
  DELAYED: 'DELAYED',
  COMPLETED: 'COMPLETED',
};
type Project = typeof schema.project.$inferSelect;
type Milestone = typeof schema.milestone.$inferSelect;
type Report = typeof schema.financialReport.$inferSelect;
const MILESTONE_STATUS_OF: Record<MasterRegisterBucket, Milestone['status']> = {
  SANCTIONED_NOT_STARTED: 'NOT_STARTED',
  IN_PROGRESS: 'IN_PROGRESS',
  DELAYED: 'DELAYED',
  COMPLETED: 'COMPLETED',
};
const MILESTONE_TITLE = 'Overall work';

const refOf = (p: ProjectRef): ProjectRef => ({id: p.id, slug: p.slug, referenceNumber: p.referenceNumber});
/** Changes with every save of the project, its money records or its milestones. */
const versionOf = (p: Project, reports: Report[], milestones: Milestone[]): string =>
  `${Math.max(...[p, ...reports, ...milestones].map((row) => row.updatedAt.getTime()))}/${reports.length}/${milestones.length}`;
/** The release day the officer entered. Null when it was left blank, so that it keeps following the sanction date. */
const enteredReleaseDate = (debitDate: string | undefined, sanctionDate: string | null): string | null => (debitDate && debitDate !== sanctionDate ? debitDate : null);
const releaseDateOf = (d: DirectProject): string => (d.releasedAmount > 0 && d.releasedDate ? d.releasedDate : d.sanctionLetterDate);
const startOfDay = (date: string) => new Date(`${date}T00:00:00Z`);

/** RGH-CSR-2024-25-K7QX: the financial year, then four random characters. */
function newReference(financialYear: string): string {
  const random = [...crypto.getRandomValues(new Uint8Array(4))].map((b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
  return `RGH-CSR-${financialYear}-${random}`;
}

const projectFields = (d: DirectProject) => ({
  title: d.title,
  sector: d.sector,
  departmentId: d.departmentId,
  blockId: d.blockId,
  panchayat: d.panchayat,
  village: d.village,
  needStatement: d.needStatement,
  approvedBudget: String(d.sanctionedAmount),
  targetBeneficiaries: d.targetBeneficiaries,
  financialYear: d.financialYear,
  sanctionLetterDate: d.sanctionLetterDate,
  approvalReference: d.sanctionLetterNo,
  coverImageUrl: d.coverImageUrl,
});

const milestoneFields = (d: DirectProject, completedAt: Date | null = null) => ({
  ownerOrganizationId: d.agencyId,
  status: MILESTONE_STATUS_OF[d.progressBucket],
  progressPercent: d.progressBucket === 'COMPLETED' ? 100 : d.physicalPercent,
  completedAt: d.progressBucket === 'COMPLETED' ? (completedAt ?? new Date()) : null,
});

const reportFields = (d: DirectProject) => ({
  organizationId: d.corporateId ?? d.agencyId,
  periodStart: d.sanctionLetterDate,
  periodEnd: releaseDateOf(d),
  csrCommitment: String(d.sanctionedAmount),
  fundsReleased: String(d.releasedAmount),
  expenditureReported: String(d.expenditureVerified),
  expenditureVerified: String(d.expenditureVerified),
});

async function attachDocument(tx: Tx, actor: Actor, documentId: string, projectId: string): Promise<void> {
  const attached = await tx
    .update(schema.document)
    .set({projectId})
    .where(
      and(
        eq(schema.document.id, documentId),
        isNull(schema.document.projectId),
        isNull(schema.document.organizationId),
        isNull(schema.document.deletedAt),
        eq(schema.document.uploadedBy, actor.id),
      ),
    )
    .returning({id: schema.document.id});
  if (attached.length === 0) throw new UserFacingError('The document was not found or already belongs to another project.');
}

const addMilestone = (tx: Tx, projectId: string, d: DirectProject) =>
  tx.insert(schema.milestone).values({
    ...milestoneFields(d),
    projectId,
    title: MILESTONE_TITLE,
    deliverable: d.needStatement.slice(0, 200),
    dueDate: d.sanctionLetterDate,
    sortOrder: 1,
  });

const addReport = (tx: Tx, actor: Actor, projectId: string, d: DirectProject) =>
  tx.insert(schema.financialReport).values({
    ...reportFields(d),
    projectId,
    sourceDocumentId: d.documentId,
    status: 'VERIFIED',
    submittedBy: actor.id,
    reviewedBy: actor.id,
    reviewedAt: new Date(),
  });

/** Adds a project that is approved and public at once, and deducts its released money from the fund. */
export async function createDirectProject(actor: Actor, d: DirectProject): Promise<ProjectRef> {
  assertPermission(actor.role, 'legacy.manage');
  const slug = await uniqueSlug(d.title);
  const status = STATUS_OF[d.progressBucket];
  return withTransaction(async (tx) => {
    const ledger = await lockDirectLedger(tx);
    const approvedAt = startOfDay(d.sanctionLetterDate);
    const [p] = await tx
      .insert(schema.project)
      .values({
        ...projectFields(d),
        referenceNumber: newReference(d.financialYear),
        slug,
        estimatedBudget: String(d.sanctionedAmount),
        isHistorical: true,
        approvedAt,
        approvedBy: actor.id,
        publishedAt: approvedAt,
        status,
        readinessStatus: 'SITE_READY',
        createdBy: actor.id,
      })
      .returning();
    await tx.insert(schema.projectStatusHistory).values({
      projectId: p.id,
      fromStatus: null,
      toStatus: status,
      actorUserId: actor.id,
      actorRole: actor.role,
      reason: 'Added directly by the district office.',
      reference: d.sanctionLetterNo,
    });
    await addMilestone(tx, p.id, d);
    await addReport(tx, actor, p.id, d);
    if (d.documentId) await attachDocument(tx, actor, d.documentId, p.id);
    await settleDirectRelease(tx, actor, ledger, p, {from: 0, to: d.releasedAmount, on: releaseDateOf(d)});
    await audit(
      actor,
      {action: 'project.direct.create', targetType: 'project', targetId: p.id, summary: `${p.referenceNumber}: “${p.title}” added`, after: {...d}},
      tx,
    );
    return refOf(p);
  });
}

/** Saves a correction. Money and progress are left alone when partners have since filed records of their own. */
export async function updateDirectProject(actor: Actor, input: DirectProjectUpdate): Promise<ProjectRef> {
  assertPermission(actor.role, 'legacy.manage');
  const {id, version, ...d} = input;
  return withTransaction(async (tx) => {
    const ledger = await lockDirectLedger(tx, id);
    const p = await lockWritableProject(tx, id);
    if (!p.isHistorical) throw new UserFacingError('This project follows the approval route. Edit it from its project page.');
    const reports = await tx.select().from(schema.financialReport).where(eq(schema.financialReport.projectId, id)).for('update');
    const milestones = await tx.select().from(schema.milestone).where(eq(schema.milestone.projectId, id)).for('update');
    if (versionOf(p, reports, milestones) !== version) throw new UserFacingError('Someone changed this project after you opened it. Reload the page, then make your change again.');

    const next = {...projectFields(d), ...(Number(p.estimatedBudget) === Number(p.approvedBudget) ? {estimatedBudget: String(d.sanctionedAmount)} : {})};
    const isMoved = bucketForStatus(p.status) !== d.progressBucket;
    const status = isMoved ? STATUS_OF[d.progressBucket] : p.status;
    const changes = diffRecord(p, {...next, status});
    const approvedAt = d.sanctionLetterDate === p.sanctionLetterDate ? {} : {approvedAt: startOfDay(d.sanctionLetterDate)};
    const [saved] = await tx
      .update(schema.project)
      .set({...next, ...approvedAt, status, updatedAt: new Date()})
      .where(eq(schema.project.id, p.id))
      .returning();
    if (status !== p.status) {
      await tx.insert(schema.projectStatusHistory).values({projectId: p.id, fromStatus: p.status, toStatus: status, actorUserId: actor.id, actorRole: actor.role, reason: 'Corrected by the district office.'});
    }
    await saveProgress(tx, p.id, milestones, d, isMoved);
    const released = {from: await releasedSoFar(tx, p.id, reports), to: d.releasedAmount, on: releaseDateOf(d)};
    const before = {amount: released.from, date: enteredReleaseDate(ledger.entry?.transactionDate, p.sanctionLetterDate)};
    const money = await saveMoney(tx, actor, p, reports, d, before);
    const links = await saveLinks(tx, p.id, d);
    if (money) await settleDirectRelease(tx, actor, ledger, saved, released);
    if (d.documentId) await attachDocument(tx, actor, d.documentId, p.id);
    await audit(
      actor,
      {
        action: 'project.edit',
        targetType: 'project',
        targetId: p.id,
        summary: `${p.referenceNumber}: ${changes.fields.length + links.fields.length + (money?.fields.length ?? 0)} field(s) edited`,
        before: {...changes.before, ...links.before, ...money?.before},
        after: {...changes.after, ...links.after, ...money?.after},
      },
      tx,
    );
    return refOf(saved);
  });
}

/** The released total the form was opened with. The passbook can be ahead of the project's own record. */
async function releasedSoFar(tx: Tx, projectId: string, reports: Report[]): Promise<number> {
  const recorded = (latestFinanceByProject(reports).get(projectId) ?? NO_FINANCE).released;
  return Math.max(recorded, await releasedInLedger(tx, projectId));
}

/** The company and agency the district named. Records that partners filed do not say whose project it is. */
async function getLinks(db: Pick<Tx, 'select'>, projectId: string) {
  const reports = await db
    .select({id: schema.financialReport.id, organizationId: schema.financialReport.organizationId})
    .from(schema.financialReport)
    .innerJoin(schema.user, eq(schema.user.id, schema.financialReport.submittedBy))
    .where(and(eq(schema.financialReport.projectId, projectId), isNull(schema.user.organizationId)))
    .orderBy(asc(schema.financialReport.createdAt), asc(schema.financialReport.id));
  const milestones = await db
    .select({id: schema.milestone.id, agencyId: schema.milestone.ownerOrganizationId})
    .from(schema.milestone)
    .where(eq(schema.milestone.projectId, projectId))
    .orderBy(asc(schema.milestone.createdAt), asc(schema.milestone.id));
  return {reports, milestones, organizationId: reports[0]?.organizationId ?? null, agencyId: milestones[0]?.agencyId ?? null};
}

/** Moves every record of the previous company or agency to the one on the form. The previous one loses its access. */
async function saveLinks(tx: Tx, projectId: string, d: DirectProject) {
  const links = await getLinks(tx, projectId);
  const {organizationId} = reportFields(d);
  const changes = diffRecord({organizationId: links.organizationId, agencyId: links.agencyId}, {organizationId, agencyId: d.agencyId});
  if (organizationId !== links.organizationId) {
    const ids = links.reports.filter((r) => r.organizationId === links.organizationId).map((r) => r.id);
    if (ids.length === 0) throw new UserFacingError('The district has no money record on this project. Add one on the project page and choose the company there.');
    await tx.update(schema.financialReport).set({organizationId}).where(inArray(schema.financialReport.id, ids));
  }
  if (d.agencyId !== links.agencyId) {
    const ids = links.milestones.filter((m) => m.agencyId === links.agencyId).map((m) => m.id);
    await tx.update(schema.milestone).set({ownerOrganizationId: d.agencyId}).where(inArray(schema.milestone.id, ids));
  }
  return changes;
}

/** Work kept in several milestones is corrected on the project page. */
async function saveProgress(tx: Tx, projectId: string, milestones: Milestone[], d: DirectProject, isMoved: boolean): Promise<void> {
  if (milestones.length > 1) return;
  const [current] = milestones;
  if (!current) return void (await addMilestone(tx, projectId, d));
  if (!isMoved && d.physicalPercent === current.progressPercent) return;
  await tx.update(schema.milestone).set(milestoneFields(d, current.completedAt)).where(eq(schema.milestone.id, current.id));
}

/** The release the form was opened with. */
interface ReleaseBefore {
  amount: number;
  date: string | null;
}

/** The period runs from the sanction to the release. A period entered by hand stays until the release date changes. */
function periodPatch(p: Project, current: Report, d: DirectProject, before: ReleaseBefore) {
  const next = reportFields(d);
  const periodEnd = current.periodEnd === p.sanctionLetterDate || d.releasedDate !== before.date ? next.periodEnd : current.periodEnd;
  const periodStart = current.periodStart === p.sanctionLetterDate ? next.periodStart : current.periodStart;
  return {periodStart: periodStart > periodEnd ? periodEnd : periodStart, periodEnd};
}

/** Only the figures the officer changed, so other details of an older record stay as they were. */
function moneyPatch(p: Project, current: Report, d: DirectProject, before: ReleaseBefore) {
  const next = reportFields(d);
  const isVerifiedChanged = d.expenditureVerified !== Number(current.expenditureVerified ?? 0);
  return {
    ...(d.sanctionedAmount === Number(p.approvedBudget ?? p.estimatedBudget) ? {} : {csrCommitment: next.csrCommitment}),
    ...(d.releasedAmount === before.amount ? {} : {fundsReleased: next.fundsReleased}),
    ...(isVerifiedChanged ? {expenditureVerified: next.expenditureVerified, expenditureReported: String(Math.max(d.expenditureVerified, Number(current.expenditureReported ?? 0))), status: 'VERIFIED' as const} : {}),
    ...periodPatch(p, current, d, before),
  };
}

/** Null when partners have filed records too: those are corrected on the project page. */
async function saveMoney(tx: Tx, actor: Actor, p: Project, reports: Report[], d: DirectProject, before: ReleaseBefore) {
  if (reports.length > 1) return null;
  const [current] = reports;
  if (!current) {
    await addReport(tx, actor, p.id, d);
    return diffRecord({}, reportFields(d));
  }
  const next = moneyPatch(p, current, d, before);
  const changes = diffRecord(current, next);
  if (changes.fields.length > 0 || d.documentId) {
    await tx
      .update(schema.financialReport)
      .set({...next, sourceDocumentId: d.documentId ?? current.sourceDocumentId, ...(changes.fields.length > 0 ? {reviewedBy: actor.id, reviewedAt: new Date()} : {})})
      .where(eq(schema.financialReport.id, current.id));
  }
  return changes;
}

/** Companies, agencies, blocks and departments for the project form. */
export async function getDirectProjectOptions() {
  const [blocks, departments, organizations] = await Promise.all([
    listBlocks(),
    listActiveDepartments(),
    getDb()
      .select({id: schema.organization.id, name: schema.organization.legalName, kind: schema.organization.kind})
      .from(schema.organization)
      .where(isNull(schema.organization.deletedAt))
      .orderBy(asc(schema.organization.legalName)),
  ]);
  const named = (kind: string) => organizations.filter((o) => o.kind === kind).map(({id, name}) => ({id, name}));
  return {
    blocks: blocks.map(({id, name}) => ({id, name})),
    departments,
    corporates: named('CORPORATE'),
    agencies: named('IMPLEMENTING_AGENCY'),
  };
}
export type DirectProjectOptions = Awaited<ReturnType<typeof getDirectProjectOptions>>;

/** One directly added project, ready for the form. Null when it is missing or follows the approval route. */
export async function getDirectProject(id: string) {
  const db = getDb();
  const [p] = await db.select().from(schema.project).where(and(eq(schema.project.id, id), eq(schema.project.isHistorical, true), isNull(schema.project.deletedAt)));
  if (!p) return null;
  const [reports, milestones, entries, sanctions, freeze, links] = await Promise.all([
    db.select().from(schema.financialReport).where(eq(schema.financialReport.projectId, id)),
    db.select().from(schema.milestone).where(eq(schema.milestone.projectId, id)),
    db.select({type: schema.csrFundEntry.entryType, amount: schema.csrFundEntry.amount, date: schema.csrFundEntry.transactionDate}).from(schema.csrFundEntry).where(and(eq(schema.csrFundEntry.projectId, id), inArray(schema.csrFundEntry.entryType, [...RELEASE_TYPES]))),
    db.select({id: schema.csrFundAllocation.id}).from(schema.csrFundAllocation).where(eq(schema.csrFundAllocation.projectId, id)).limit(1),
    getFreeze('project', id),
    getLinks(db, id),
  ]);
  const money = latestFinanceByProject(reports).get(id) ?? NO_FINANCE;
  const total = (rows: typeof entries) => rows.reduce((sum, e) => sum + Number(e.amount), 0);
  const own = entries.filter((e) => e.type === DIRECT_RELEASE);
  return {
    id: p.id,
    version: versionOf(p, reports, milestones),
    referenceNumber: p.referenceNumber,
    title: p.title,
    financialYear: p.financialYear ?? '',
    sector: p.sector,
    departmentId: p.departmentId,
    blockId: p.blockId,
    panchayat: p.panchayat ?? '',
    village: p.village ?? '',
    needStatement: p.needStatement,
    sanctionLetterNo: p.approvalReference ?? '',
    sanctionLetterDate: p.sanctionLetterDate ?? '',
    sanctionedAmount: Number(p.approvedBudget ?? p.estimatedBudget),
    releasedAmount: Math.max(money.released, total(entries)),
    releasedDate: enteredReleaseDate(own[0]?.date, p.sanctionLetterDate) ?? '',
    expenditureVerified: money.verified,
    targetBeneficiaries: p.targetBeneficiaries,
    progressBucket: bucketForStatus(p.status) ?? ('SANCTIONED_NOT_STARTED' as const),
    physicalPercent: milestones[0]?.progressPercent ?? 0,
    organizationId: links.organizationId,
    agencyId: links.agencyId,
    coverImageUrl: p.coverImageUrl ?? '',
    freeze,
    /** False once partners have filed several records; those are corrected on the project page. */
    hasOwnMoney: reports.length <= 1,
    hasOwnProgress: milestones.length <= 1,
    /** What this project's own debit takes from the fund. */
    deducted: total(own),
    /** Money sanctioned under Funds is also released there. */
    hasSanction: sanctions.length > 0,
  };
}
export type DirectProjectRecord = NonNullable<Awaited<ReturnType<typeof getDirectProject>>>;

/** Every project on one page, newest first, whichever way it was added. */
export async function listAllProjects() {
  const db = getDb();
  const p = schema.project;
  const isShown = and(isNull(p.deletedAt), ne(p.status, 'ARCHIVED'));
  const [rows, reports, ledgerReleases, releaseDates] = await Promise.all([
    db
      .select({
        id: p.id,
        referenceNumber: p.referenceNumber,
        title: p.title,
        status: p.status,
        financialYear: p.financialYear,
        blockName: schema.administrativeUnit.name,
        approvedBudget: p.approvedBudget,
        estimatedBudget: p.estimatedBudget,
        targetBeneficiaries: p.targetBeneficiaries,
        isHistorical: p.isHistorical,
        isFrozen: projectIsFrozen,
      })
      .from(p)
      .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, p.blockId))
      .where(isShown)
      .orderBy(desc(p.createdAt)),
    db
      .select({
        projectId: schema.financialReport.projectId,
        organizationId: schema.financialReport.organizationId,
        status: schema.financialReport.status,
        periodEnd: schema.financialReport.periodEnd,
        createdAt: schema.financialReport.createdAt,
        csrCommitment: schema.financialReport.csrCommitment,
        fundsReleased: schema.financialReport.fundsReleased,
        expenditureReported: schema.financialReport.expenditureReported,
        expenditureVerified: schema.financialReport.expenditureVerified,
        otherSchemeFunding: schema.financialReport.otherSchemeFunding,
      })
      .from(schema.financialReport)
      .innerJoin(p, eq(p.id, schema.financialReport.projectId))
      .where(isShown),
    getLedgerReleases(),
    getLastReleaseDates(),
  ]);
  const money = withLedgerReleases(latestFinanceByProject(reports), ledgerReleases);
  return rows.map(({approvedBudget, estimatedBudget, ...row}) => ({
    ...row,
    /** Until a project is approved, `sanctioned` is only its estimate. */
    isSanctioned: bucketForStatus(row.status) !== null,
    sanctioned: Number(approvedBudget ?? estimatedBudget),
    released: (money.get(row.id) ?? NO_FINANCE).released,
    /** The latest release in the passbook. Null when the passbook has none: a report's period is not a release day. */
    releasedDate: releaseDates.get(row.id) ?? null,
  }));
}
export type ProjectRow = Awaited<ReturnType<typeof listAllProjects>>[number];
