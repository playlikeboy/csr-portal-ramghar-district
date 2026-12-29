import {and, eq, inArray, like, or} from 'drizzle-orm';
import {afterAll, beforeAll, describe, expect, it} from 'vitest';
import type {Actor} from '@/server/authz';
import {getDb, schema, withTransaction} from '@/server/db';
import type {FinanceRecord, ProjectRecord} from '@/server/project-input';
import {createHistoricalProject, getDcExecutiveData} from '@/server/services/dc-dashboard';
import {uploadDocument} from '@/server/services/documents';
import {getFreeze} from '@/server/services/freeze';
import {
  deleteFundAccount,
  deleteFundAllocation,
  deleteFundEntry,
  freezeFundRecord,
  unfreezeFundRecord,
  updateFundAccount,
  updateFundEntry,
} from '@/server/services/fund-admin';
import {allocateFund, createFundAccount, getFundDashboard, recordFundCredit, releaseFund} from '@/server/services/funds';
import {createMilestone, deleteMilestone, listMilestones, updateMilestone} from '@/server/services/milestones';
import {createImpactIndicator, reviewFinancialReport, reviewImpactObservation, reviewProgressUpdate} from '@/server/services/monitoring-review';
import {reviewPartnerFundSubmission, submitPartnerFund, updatePartnerFund, withdrawPartnerFund} from '@/server/services/partner-funds';
import {partnerProjectIds} from '@/server/services/partner';
import {assignInterest, createPartnership, logInterestActivity, setInterestStatus, updatePartnershipStatus} from '@/server/services/partnerships';
import {deleteFinanceRecord, deleteProject, freezeProject, saveFinanceRecord, unfreezeProject, updateProjectRecord} from '@/server/services/project-admin';
import {listProjects, parseProjectFilters} from '@/server/services/project-queries';
import {addInternalComment, getProjectById, transitionProject} from '@/server/services/projects';
import {submitFinancialReport, submitImpactObservation, submitProgress} from '@/server/services/reporting';

const TAG = `RC-${Date.now()}`;
const FROZEN = /is frozen/;
const NOBODY = /do not have permission/;
const createdProjects: string[] = [];
const createdAccounts: string[] = [];

let nodal: Actor;
let collector: Actor;
let department: Actor;
let auditor: Actor;
let company: Actor;
let agency: Actor;
let blockId: string;

async function actorFor(role: Actor['role'], email?: string): Promise<Actor> {
  const [u] = await getDb()
    .select()
    .from(schema.user)
    .where(and(eq(schema.user.role, role), eq(schema.user.isActive, true), email ? eq(schema.user.email, email) : undefined))
    .limit(1);
  if (!u) throw new Error(`The demo data has no ${role}. Run scripts/seed.ts on the local database first.`);
  return {...u, mfaEnabled: false, mfaCompleted: true, hasSeenGuide: true, ip: null, userAgent: 'vitest'} as unknown as Actor;
}

async function newProject(title: string): Promise<string> {
  const p = await createHistoricalProject(nodal, {
    title: `${TAG} ${title}`,
    financialYear: '2024-25',
    sector: 'EDUCATION',
    departmentId: department.departmentId!,
    blockId,
    needStatement: 'Test need',
    sanctionLetterNo: `${TAG}/1`,
    sanctionLetterDate: '2024-06-01',
    sanctionedAmount: 500_000,
    releasedAmount: 200_000,
    expenditureVerified: 100_000,
    progressBucket: 'IN_PROGRESS',
    physicalPercent: 20,
  });
  createdProjects.push(p.id);
  return p.id;
}

async function recordOf(id: string): Promise<ProjectRecord> {
  const p = (await getProjectById(id))!;
  return {...p, estimatedBudget: Number(p.estimatedBudget), approvedBudget: p.approvedBudget === null ? null : Number(p.approvedBudget), loadedAt: p.updatedAt.toISOString()} as unknown as ProjectRecord;
}

const editable = (r: ProjectRecord, patch: Partial<ProjectRecord>): ProjectRecord => ({
  id: r.id,
  loadedAt: r.loadedAt,
  departmentId: r.departmentId,
  title: r.title,
  sector: r.sector,
  subsector: r.subsector,
  readinessStatus: r.readinessStatus,
  needStatement: r.needStatement,
  objectives: r.objectives,
  proposedIntervention: r.proposedIntervention,
  description: r.description,
  blockId: r.blockId,
  panchayat: r.panchayat,
  village: r.village,
  locationDescription: r.locationDescription,
  latitude: r.latitude,
  longitude: r.longitude,
  isLocationSensitive: r.isLocationSensitive,
  targetBeneficiaries: r.targetBeneficiaries,
  beneficiaryDefinition: r.beneficiaryDefinition,
  beneficiaryMethodology: r.beneficiaryMethodology,
  estimatedBudget: r.estimatedBudget,
  estimateDate: r.estimateDate,
  durationMonths: r.durationMonths,
  startDate: r.startDate,
  expectedCompletionDate: r.expectedCompletionDate,
  expectedOutputs: r.expectedOutputs,
  expectedOutcomes: r.expectedOutcomes,
  environmentalConsiderations: r.environmentalConsiderations,
  operationMaintenancePlan: r.operationMaintenancePlan,
  schemeConvergence: r.schemeConvergence,
  coverImageUrl: r.coverImageUrl,
  approvedBudget: r.approvedBudget,
  approvalReference: r.approvalReference,
  sanctionLetterDate: r.sanctionLetterDate,
  financialYear: r.financialYear,
  ...patch,
});

const money = (projectId: string, patch: Partial<FinanceRecord> = {}): FinanceRecord => ({
  id: null,
  projectId,
  organizationId: null,
  periodStart: '2025-04-01',
  periodEnd: '2025-09-30',
  csrCommitment: 500_000,
  fundsReleased: 300_000,
  expenditureReported: 250_000,
  expenditureVerified: null,
  otherSchemeFunding: null,
  otherSchemeName: null,
  ...patch,
});

async function newAccount(openingBalance: number): Promise<string> {
  const a = await createFundAccount(nodal, {accountName: `${TAG} account`, bankName: 'Test Bank', openingBalance, openingBalanceDate: '2024-04-01'});
  createdAccounts.push(a.id);
  return a.id;
}

const credit = (accountId: string, amount: number) =>
  recordFundCredit(nodal, {accountId, entryType: 'COMPANY_RECEIPT', amount, transactionDate: '2024-07-01', bankReference: '000123', sourceName: `${TAG} company`, narration: 'Test receipt'});

const sanction = (accountId: string, sourceEntryId: string, projectId: string, amount: number) =>
  allocateFund(nodal, {accountId, sourceEntryId, projectId, amount, allocationReference: `${TAG}/A`, allocationDate: '2024-08-01', purpose: 'Test'});

const auditActions = async (targetId: string) =>
  (await getDb().select({action: schema.auditEvent.action}).from(schema.auditEvent).where(eq(schema.auditEvent.targetId, targetId))).map((a) => a.action);

beforeAll(async () => {
  [nodal, collector, department, auditor, company, agency] = await Promise.all([
    actorFor('DISTRICT_CSR_NODAL_OFFICER'),
    actorFor('COMPETENT_AUTHORITY'),
    actorFor('DEPARTMENT_SUBMITTER'),
    actorFor('AUDITOR_READ_ONLY'),
    actorFor('CORPORATE_USER', 'csr@damodar.demo'),
    actorFor('IMPLEMENTING_AGENCY_USER', 'programs@sahyog.demo'),
  ]);
  const [block] = await getDb().select().from(schema.administrativeUnit).where(eq(schema.administrativeUnit.unitType, 'BLOCK')).limit(1);
  blockId = block.id;
});

afterAll(async () => {
  const db = getDb();
  const accounts = [...createdAccounts, '00000000-0000-0000-0000-000000000000'];
  const projects = [...createdProjects, '00000000-0000-0000-0000-000000000000'];
  await db.delete(schema.csrFundSubmission).where(like(schema.csrFundSubmission.bankReference, `${TAG}%`));
  const allocations = await db.select({id: schema.csrFundAllocation.id}).from(schema.csrFundAllocation).where(inArray(schema.csrFundAllocation.accountId, accounts));
  if (allocations.length) await db.delete(schema.csrFundRelease).where(inArray(schema.csrFundRelease.allocationId, allocations.map((a) => a.id)));
  await db.delete(schema.csrFundAllocation).where(inArray(schema.csrFundAllocation.accountId, accounts));
  await db.delete(schema.csrFundEntry).where(or(inArray(schema.csrFundEntry.accountId, accounts), like(schema.csrFundEntry.bankReference, `${TAG}%`)));
  await db.delete(schema.csrFundAccount).where(inArray(schema.csrFundAccount.id, accounts));
  for (const table of [schema.financialReport, schema.milestone, schema.projectReview, schema.projectStatusHistory, schema.document]) {
    await db.delete(table).where(inArray(table.projectId, projects));
  }
  await db.delete(schema.project).where(inArray(schema.project.id, projects));
  for (const id of [...createdProjects, ...createdAccounts]) await db.delete(schema.systemSetting).where(like(schema.systemSetting.key, `frozen.%.${id}`));
});

describe('editing a project', () => {
  it('saves the change, keeps the public address and records the old values', async () => {
    const id = await newProject('edit');
    const before = await recordOf(id);
    const saved = await updateProjectRecord(nodal, editable(before, {title: `${TAG} edited title`, approvedBudget: 640_000, village: 'Dulmi'}));

    const after = (await getProjectById(id))!;
    expect(after).toMatchObject({title: `${TAG} edited title`, approvedBudget: '640000.00', village: 'Dulmi', status: 'IMPLEMENTATION'});
    expect(saved.slug).toBe(saved.previousSlug);
    const [event] = await getDb()
      .select()
      .from(schema.auditEvent)
      .where(and(eq(schema.auditEvent.targetId, id), eq(schema.auditEvent.action, 'project.edit')));
    expect(event.beforeData).toMatchObject({title: `${TAG} edit`, approvedBudget: '500000.00'});
    expect(Object.keys(event.afterData as object).sort()).toEqual(['approvedBudget', 'title', 'village']);
  });

  it('refuses a form that was opened before a newer save', async () => {
    const id = await newProject('stale');
    const opened = await recordOf(id);
    await updateProjectRecord(nodal, editable(opened, {approvalReference: 'DC/77'}));
    await expect(updateProjectRecord(nodal, editable(opened, {village: 'Dulmi'}))).rejects.toThrow(/Someone changed this project/);
    expect((await getProjectById(id))!).toMatchObject({approvalReference: 'DC/77', village: null});
  });

  it('writes nothing when nothing changed', async () => {
    const id = await newProject('same');
    await updateProjectRecord(nodal, editable(await recordOf(id), {}));
    expect(await auditActions(id)).not.toContain('project.edit');
  });

  it('refuses every role but the nodal officer', async () => {
    const id = await newProject('roles');
    const record = editable(await recordOf(id), {title: 'Taken over'});
    for (const actor of [collector, department, auditor, company]) {
      await expect(updateProjectRecord(actor, record)).rejects.toThrow(NOBODY);
      await expect(deleteProject(actor, id, 'x')).rejects.toThrow(NOBODY);
      await expect(saveFinanceRecord(actor, money(id))).rejects.toThrow(NOBODY);
    }
    for (const actor of [department, auditor, company]) await expect(freezeProject(actor, id, 'x')).rejects.toThrow(NOBODY);
  });

  it('adds, corrects and deletes money records, and moves the status with the verified amount', async () => {
    const id = await newProject('money');
    await saveFinanceRecord(nodal, money(id));
    const rows = () => getDb().select().from(schema.financialReport).where(and(eq(schema.financialReport.projectId, id), eq(schema.financialReport.periodEnd, '2025-09-30')));
    const [added] = await rows();
    expect(added).toMatchObject({status: 'SUBMITTED', expenditureVerified: null});

    await saveFinanceRecord(nodal, money(id, {id: added.id, expenditureVerified: 240_000}));
    expect((await rows())[0]).toMatchObject({status: 'VERIFIED', expenditureVerified: '240000.00', reviewedBy: nodal.id});
    await saveFinanceRecord(nodal, money(id, {id: added.id}));
    expect((await rows())[0]).toMatchObject({status: 'SUBMITTED', expenditureVerified: null});

    const other = await newProject('other');
    await expect(deleteFinanceRecord(nodal, {id: added.id, projectId: other, reason: 'x'})).rejects.toThrow(/not found/);
    await deleteFinanceRecord(nodal, {id: added.id, projectId: id, reason: 'Wrong period'});
    expect(await rows()).toHaveLength(0);
  });
});

describe('freezing a project', () => {
  it('blocks every writer, then opens again after unfreeze', async () => {
    const id = await newProject('freeze');
    const [milestone] = await listMilestones(id);
    const accountId = await newAccount(0);
    const receipt = await credit(accountId, 90_000);
    const allocation = await sanction(accountId, receipt.id, id, 40_000);
    await freezeProject(collector, id, 'Audit under way');
    expect(await getFreeze('project', id)).toMatchObject({reason: 'Audit under way', frozenBy: collector.id, frozenByName: collector.name});

    const record = editable(await recordOf(id), {title: 'Changed while frozen'});
    const file = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d])], 'a.pdf', {type: 'application/pdf'});
    const writers: Array<[string, () => Promise<unknown>]> = [
      ['edit', () => updateProjectRecord(nodal, record)],
      ['delete', () => deleteProject(nodal, id, 'x')],
      ['money record', () => saveFinanceRecord(nodal, money(id))],
      ['workflow', () => transitionProject(nodal, id, 'mark_delayed', {reason: 'x'})],
      ['comment', () => addInternalComment(nodal, id, 'x')],
      ['new milestone', () => createMilestone(nodal, {projectId: id, title: 'x', dueDate: '2027-01-01'})],
      ['milestone', () => updateMilestone(nodal, milestone.id, {progressPercent: 90})],
      ['milestone delete', () => deleteMilestone(nodal, milestone.id)],
      ['document', () => uploadDocument(nodal, {projectId: id, documentType: 'OTHER', title: 'x', classification: 'INTERNAL', file})],
      ['sanction', () => sanction(accountId, receipt.id, id, 10_000)],
      ['sanction delete', () => deleteFundAllocation(nodal, {allocationId: allocation.id, reason: 'x'})],
      ['release', () => releaseFund(nodal, {accountId, allocationId: allocation.id, amount: 10_000, releaseDate: '2024-09-01', instalmentNumber: 1, paymentReference: 'x'})],
      ['company deposit', () => submitPartnerFund(company, {amount: 1000, transactionDate: '2025-01-01', paymentMode: 'RTGS_NEFT', bankReference: `${TAG}-F`, narration: 'x', projectId: id})],
    ];
    for (const [name, write] of writers) await expect(write(), name).rejects.toThrow(FROZEN);
    await expect(freezeProject(nodal, id, 'again')).rejects.toThrow(/already frozen/);
    expect((await getProjectById(id))!.title).toBe(`${TAG} freeze`);
    expect((await listMilestones(id))[0].progressPercent).toBe(milestone.progressPercent);

    await unfreezeProject(nodal, id);
    await updateProjectRecord(nodal, editable(await recordOf(id), {title: `${TAG} open again`}));
    expect((await getProjectById(id))!.title).toBe(`${TAG} open again`);
    expect(await auditActions(id)).toEqual(expect.arrayContaining(['project.freeze', 'project.unfreeze', 'project.edit']));
  });

  it('blocks partners and reviewers on a running project', async () => {
    const db = getDb();
    const ids = await partnerProjectIds(agency.organizationId!);
    const [project] = await db
      .select()
      .from(schema.project)
      .where(and(inArray(schema.project.id, ids), inArray(schema.project.status, ['IMPLEMENTATION', 'DELAYED'])))
      .limit(1);
    const id = project.id;
    const [[partnership], [interest], [report], [update], indicators] = await Promise.all([
      db.select().from(schema.partnership).where(eq(schema.partnership.projectId, id)).limit(1),
      db.select().from(schema.partnerInterest).where(eq(schema.partnerInterest.projectId, id)).limit(1),
      db.select().from(schema.financialReport).where(and(eq(schema.financialReport.projectId, id), eq(schema.financialReport.status, 'SUBMITTED'))).limit(1),
      db.select().from(schema.progressUpdate).where(and(eq(schema.progressUpdate.projectId, id), eq(schema.progressUpdate.status, 'SUBMITTED'))).limit(1),
      db.select().from(schema.impactIndicator).where(eq(schema.impactIndicator.projectId, id)),
    ]);
    const [observation] = indicators.length
      ? await db.select().from(schema.impactObservation).where(inArray(schema.impactObservation.indicatorId, indicators.map((i) => i.id))).limit(1)
      : [];
    const period = {periodStart: '2026-01-01', periodEnd: '2026-01-31'};
    const writers: Array<[string, unknown, () => Promise<unknown>]> = [
      ['progress', id, () => submitProgress(agency, {...period, projectId: id, milestoneId: null, narrative: 'x', physicalProgressValue: null, physicalProgressUnit: null, milestoneProgressPercent: null, replacesId: null})],
      ['finance', id, () => submitFinancialReport(agency, {...period, projectId: id, csrCommitment: null, fundsReleased: '1', expenditureReported: null, otherSchemeFunding: null, otherSchemeName: null})],
      ['impact', indicators[0], () => submitImpactObservation(agency, {...period, indicatorId: indicators[0].id, actualValue: '1', measurementMethod: 'x', evidenceSource: null})],
      ['indicator', id, () => createImpactIndicator(nodal, {projectId: id, name: 'x', definition: 'x', unit: 'x', methodology: 'x', frequency: 'ANNUAL'})],
      ['progress review', update, () => reviewProgressUpdate(nodal, update.id, 'ACCEPTED', 'x')],
      ['finance review', report, () => reviewFinancialReport(nodal, report.id, {decision: 'RETURNED', comment: 'x'})],
      ['impact review', observation, () => reviewImpactObservation(nodal, observation.id, 'ACCEPTED', 'x')],
      ['partnership', partnership, () => updatePartnershipStatus(nodal, partnership.id, 'TERMINATED', 'x')],
      ['new partnership', id, () => createPartnership(nodal, {projectId: id, agreementReference: 'x', effectiveDate: '2026-01-01', reportingSchedule: 'MONTHLY', status: 'DRAFT', funderOrganizationIds: [company.organizationId!], agencyOrganizationIds: [], advanceProject: false})],
      ['interest owner', interest, () => assignInterest(nodal, interest.id, nodal.id)],
      ['interest note', interest, () => logInterestActivity(nodal, interest.id, {activityType: 'CALL', occurredOn: '2026-01-01', summary: 'x'} as Parameters<typeof logInterestActivity>[2])],
      ['interest status', interest, () => setInterestStatus(nodal, interest.id, 'CLOSED', 'x')],
    ];
    await freezeProject(nodal, id, 'x');
    try {
      const tried: string[] = [];
      for (const [name, fixture, write] of writers) {
        if (!fixture) continue; // The demo data has no such record on this project.
        await expect(write(), name).rejects.toThrow(FROZEN);
        tried.push(name);
      }
      expect(tried.length).toBeGreaterThanOrEqual(8);
    } finally {
      await unfreezeProject(nodal, id);
    }
  });

  it('keeps a company deposit for a frozen project as it was', async () => {
    const id = await newProject('deposit');
    const deposit = {amount: 1_000, transactionDate: '2025-01-01', paymentMode: 'RTGS_NEFT' as const, bankReference: `${TAG}-D`, narration: 'x', projectId: id};
    const submission = await submitPartnerFund(company, deposit);
    await freezeProject(nodal, id, 'x');
    await expect(updatePartnerFund(company, {...deposit, submissionId: submission.id, projectId: null, amount: 5})).rejects.toThrow(FROZEN);
    await expect(withdrawPartnerFund(company, submission.id)).rejects.toThrow(FROZEN);
    for (const decision of ['APPROVE', 'RETURN'] as const) await expect(reviewPartnerFundSubmission(nodal, {submissionId: submission.id, decision, comment: 'x'})).rejects.toThrow(FROZEN);
    await unfreezeProject(nodal, id);
    await updatePartnerFund(company, {...deposit, submissionId: submission.id, amount: 1_500});
  });

  it('marks only the frozen project in the project list', async () => {
    const [a, b] = [await newProject('list-a'), await newProject('list-b')];
    await freezeProject(nodal, a, 'x');
    const {rows} = await listProjects(nodal, parseProjectFilters({q: `${TAG} list-`}));
    expect(Object.fromEntries(rows.map((r) => [r.id, r.isFrozen]))).toEqual({[a]: true, [b]: false});
    await unfreezeProject(nodal, a);
  });
});

describe('deleting a project', () => {
  it('waits for its sanction to be deleted, then leaves lists and district totals', async () => {
    const id = await newProject('delete');
    const accountId = await newAccount(0);
    const receipt = await credit(accountId, 90_000);
    const allocation = await sanction(accountId, receipt.id, id, 40_000);
    await expect(deleteProject(nodal, id, 'Duplicate')).rejects.toThrow(/Money is sanctioned/);
    await deleteFundAllocation(nodal, {allocationId: allocation.id, reason: 'Duplicate'});

    const before = await getDcExecutiveData();
    await deleteProject(nodal, id, 'Duplicate');
    const after = await getDcExecutiveData();
    expect(await getProjectById(id)).toBeNull();
    expect((await listProjects(nodal, parseProjectFilters({q: `${TAG} delete`}))).rows).toHaveLength(0);
    expect(before.masterRegister.some((r) => r.id === id)).toBe(true);
    expect(after.masterRegister.some((r) => r.id === id)).toBe(false);
    expect(JSON.stringify(after)).not.toContain(id);
    await expect(updateProjectRecord(nodal, editable({id} as ProjectRecord, {blockId, departmentId: department.departmentId!, title: 'x', needStatement: 'x', estimatedBudget: 1}))).rejects.toThrow(/not found/);
  });
});

describe('a deposit for a project deleted in the meantime', () => {
  it('is credited without the project', async () => {
    const id = await newProject('gone');
    const accountId = await newAccount(0);
    const submission = await submitPartnerFund(company, {amount: 3_000, transactionDate: '2025-01-01', paymentMode: 'RTGS_NEFT', bankReference: `${TAG}-G`, narration: 'x', projectId: id});
    await deleteProject(nodal, id, 'Duplicate');
    await reviewPartnerFundSubmission(nodal, {submissionId: submission.id, decision: 'APPROVE'});
    const [entry] = await getDb().select().from(schema.csrFundEntry).where(eq(schema.csrFundEntry.bankReference, `${TAG}-G`));
    expect(entry).toMatchObject({accountId, amount: '3000.00', projectId: null});
  });
});

describe('correcting the bank ledger', () => {
  const entryPatch = (entryId: string, amount: number) => ({entryId, amount, transactionDate: '2024-07-02', bankReference: '123', sourceName: `${TAG} company`, organizationId: null, narration: 'Corrected'});

  it('edits a receipt, but never below what it already pays for', async () => {
    const accountId = await newAccount(0);
    const receipt = await credit(accountId, 90_000);
    const project = await newProject('ledger');
    const allocation = await sanction(accountId, receipt.id, project, 60_000);

    await updateFundEntry(nodal, entryPatch(receipt.id, 80_000));
    expect((await getFundDashboard(accountId)).entries[0]).toMatchObject({amount: '80000.00', bankReference: '123', narration: 'Corrected'});
    await expect(updateFundEntry(nodal, entryPatch(receipt.id, 50_000))).rejects.toThrow(/already sanctioned/);
    await expect(deleteFundEntry(nodal, {entryId: receipt.id, reason: 'x'})).rejects.toThrow(/Delete that sanction first/);

    const release = await releaseFund(nodal, {accountId, allocationId: allocation.id, amount: 20_000, releaseDate: '2024-09-01', instalmentNumber: 1, paymentReference: 'x'});
    await expect(updateFundEntry(nodal, entryPatch(release.ledgerEntryId, 10))).rejects.toThrow(/project release/);
    await expect(deleteFundAllocation(nodal, {allocationId: allocation.id, reason: 'x'})).rejects.toThrow(/has been released/);
    await deleteFundEntry(nodal, {entryId: release.ledgerEntryId, reason: 'Paid twice'});
    const board = await getFundDashboard(accountId);
    expect(board.position).toMatchObject({bankBalance: 80_000, totalReleased: 0, reserved: 60_000});
    await deleteFundAllocation(nodal, {allocationId: allocation.id, reason: 'x'});
    await deleteFundEntry(nodal, {entryId: receipt.id, reason: 'x'});
    expect((await getFundDashboard(accountId)).position!.bankBalance).toBe(0);
  });

  it('corrects an opening balance that repeats a receipt, but keeps promised money covered', async () => {
    const accountId = await newAccount(100_000);
    const receipt = await credit(accountId, 100_000);
    const project = await newProject('opening');
    const patch = {accountId, accountName: `${TAG} account`, bankName: 'Test Bank', branchName: null, maskedAccountNumber: null, openingBalanceDate: '2024-04-01'};
    await updateFundAccount(nodal, {...patch, openingBalance: 0});
    expect((await getFundDashboard(accountId)).position!.bankBalance).toBe(100_000);
    await expect(updateFundAccount(nodal, {...patch, openingBalance: 0, openingBalanceDate: '2024-08-01'})).rejects.toThrow(/has an entry on 2024-07-01/);

    await updateFundAccount(nodal, {...patch, openingBalance: 50_000});
    await sanction(accountId, receipt.id, project, 100_000);
    await updateFundAccount(nodal, {...patch, openingBalance: 0});
    await expect(deleteFundAccount(nodal, {accountId, reason: 'x'})).rejects.toThrow(/still has passbook entries/);
  });

  it('freezes one entry, or the whole ledger', async () => {
    const accountId = await newAccount(0);
    const receipt = await credit(accountId, 5_000);
    await freezeFundRecord(collector, 'fund_entry', receipt.id, 'Checked');
    expect((await getFundDashboard(accountId)).entries[0].isFrozen).toBe(true);
    await expect(updateFundEntry(nodal, entryPatch(receipt.id, 1))).rejects.toThrow(FROZEN);
    await expect(deleteFundEntry(nodal, {entryId: receipt.id, reason: 'x'})).rejects.toThrow(FROZEN);
    await unfreezeFundRecord(nodal, 'fund_entry', receipt.id);

    await freezeFundRecord(nodal, 'fund_account', accountId, 'Year closed');
    await expect(credit(accountId, 10)).rejects.toThrow(FROZEN);
    await expect(updateFundEntry(nodal, entryPatch(receipt.id, 1))).rejects.toThrow(FROZEN);
    await expect(deleteFundAccount(nodal, {accountId, reason: 'x'})).rejects.toThrow(FROZEN);
    await unfreezeFundRecord(nodal, 'fund_account', accountId);
    await deleteFundEntry(nodal, {entryId: receipt.id, reason: 'x'});
    await deleteFundAccount(nodal, {accountId, reason: 'Opened by mistake'});
    expect((await getFundDashboard(accountId)).account?.id).not.toBe(accountId);
  });

  it('returns a company submission to review when its entry is deleted', async () => {
    const accountId = await newAccount(0);
    const submission = await submitPartnerFund(company, {amount: 7_000, transactionDate: '2025-01-01', paymentMode: 'RTGS_NEFT', bankReference: `${TAG}-S`, narration: 'Deposit'});
    await reviewPartnerFundSubmission(nodal, {submissionId: submission.id, decision: 'APPROVE'});
    const entry = (await getFundDashboard(accountId)).entries.find((e) => e.bankReference === `${TAG}-S`)!;
    expect(entry.isFromSubmission).toBe(true);
    await expect(updateFundEntry(nodal, entryPatch(entry.id, 1))).rejects.toThrow(/company submission/);
    await deleteFundEntry(nodal, {entryId: entry.id, reason: 'Wrong amount'});
    const [row] = await getDb().select().from(schema.csrFundSubmission).where(eq(schema.csrFundSubmission.id, submission.id));
    expect(row).toMatchObject({status: 'PENDING', ledgerEntryId: null, reviewedBy: null});
  });

  it('refuses roles that do not manage funds', async () => {
    const accountId = await newAccount(0);
    const receipt = await credit(accountId, 5_000);
    for (const actor of [department, auditor, company]) {
      await expect(updateFundEntry(actor, entryPatch(receipt.id, 1))).rejects.toThrow(NOBODY);
      await expect(deleteFundEntry(actor, {entryId: receipt.id, reason: 'x'})).rejects.toThrow(NOBODY);
      await expect(freezeFundRecord(actor, 'fund_account', accountId, 'x')).rejects.toThrow(NOBODY);
    }
  });
});

describe('freeze and edit at the same moment', () => {
  it('makes an edit that waits behind a freeze fail', async () => {
    const id = await newProject('race');
    const record = editable(await recordOf(id), {title: `${TAG} raced`});
    const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    // Both calls queue behind this lock, the freeze first. An edit that checked before locking would then get through.
    const calls = await withTransaction(async (tx) => {
      await tx.select({id: schema.project.id}).from(schema.project).where(eq(schema.project.id, id)).for('update');
      const finished: string[] = [];
      const freeze = freezeProject(collector, id, 'x');
      void freeze.then(() => finished.push('freeze'), () => finished.push('freeze'));
      await pause(250);
      const edit = updateProjectRecord(nodal, record);
      void edit.then(() => finished.push('edit'), () => finished.push('edit'));
      await pause(250);
      return {early: [...finished], settled: Promise.allSettled([freeze, edit])};
    });
    // Neither call may finish while another writer holds the project.
    expect(calls.early).toEqual([]);
    const [freeze, edit] = await calls.settled;
    expect(freeze.status).toBe('fulfilled');
    expect(edit).toMatchObject({status: 'rejected', reason: {message: expect.stringMatching(FROZEN)}});
    expect((await getProjectById(id))!.title).toBe(`${TAG} race`);
    await unfreezeProject(nodal, id);
  });
});
