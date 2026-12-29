import {and, eq, inArray, like} from 'drizzle-orm';
import {afterAll, beforeAll, describe, expect, it, vi} from 'vitest';
import {DIRECT_RELEASE} from '@/lib/fund-labels';
import type {Actor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {DirectProjectSchema, type DirectProject} from '@/server/direct-project-input';
import {getDcExecutiveData} from '@/server/services/dc-dashboard';
import {createDirectProject, getDirectProject, listAllProjects, updateDirectProject} from '@/server/services/direct-projects';
import {deleteFundEntry, freezeFundRecord, unfreezeFundRecord, updateFundEntry} from '@/server/services/fund-admin';
import {allocateFund, createFundAccount, getFundDashboard, recordFundCredit, releaseFund} from '@/server/services/funds';
import {approveProjectNow, deleteProject, freezeProject, saveFinanceRecord, unfreezeProject} from '@/server/services/project-admin';
import {getProjectById} from '@/server/services/projects';
import {getPublicProjectRows, getPublicStats} from '@/server/services/public';
import {actorFor, directProject} from './fixtures';

// Outside a Next.js request there is no cache to read through.
vi.mock('next/cache', () => ({unstable_cache: <T>(read: T) => read, revalidateTag: vi.fn(), updateTag: vi.fn(), revalidatePath: vi.fn()}));

const TAG = `DP-${Date.now()}`;
const FROZEN = /is frozen/;
const NOBODY = /do not have permission/;
const createdProjects: string[] = [];
const createdAccounts: string[] = [];

let nodal: Actor;
let company: Actor;
let others: Actor[];
let departmentId: string;
let blockId: string;

const form = (title: string, patch: Partial<DirectProject> = {}): DirectProject => directProject({title: `${TAG} ${title}`, departmentId, blockId, ...patch});

async function add(title: string, patch: Partial<DirectProject> = {}): Promise<string> {
  const {id} = await createDirectProject(nodal, form(title, patch));
  createdProjects.push(id);
  return id;
}

async function save(id: string, title: string, patch: Partial<DirectProject> = {}): Promise<void> {
  const {version} = (await getDirectProject(id))!;
  await updateDirectProject(nodal, {...form(title, patch), id, version});
}

/** The newest account is the one the portal works with. */
async function newAccount(openingBalance: number): Promise<string> {
  const a = await createFundAccount(nodal, {accountName: `${TAG} account`, bankName: 'Test Bank', openingBalance, openingBalanceDate: '2024-04-01'});
  createdAccounts.push(a.id);
  return a.id;
}

const debits = (projectId: string) => getDb().select().from(schema.csrFundEntry).where(and(eq(schema.csrFundEntry.projectId, projectId), eq(schema.csrFundEntry.entryType, DIRECT_RELEASE)));
const reportOf = async (projectId: string) => (await getDb().select().from(schema.financialReport).where(eq(schema.financialReport.projectId, projectId)))[0];
const balance = async (accountId: string) => (await getFundDashboard(accountId)).position!.bankBalance;

/** Corrects the district's own money record, as the project page does. */
async function correctRelease(projectId: string, fundsReleased: number): Promise<void> {
  const [own] = await getDb().select().from(schema.financialReport).where(and(eq(schema.financialReport.projectId, projectId), eq(schema.financialReport.submittedBy, nodal.id)));
  await saveFinanceRecord(nodal, {
    id: own.id,
    projectId,
    organizationId: own.organizationId,
    periodStart: own.periodStart,
    periodEnd: own.periodEnd,
    csrCommitment: 500_000,
    fundsReleased,
    expenditureReported: 100_000,
    expenditureVerified: 100_000,
    otherSchemeFunding: null,
    otherSchemeName: null,
  });
}

beforeAll(async () => {
  const [officer, department, ...rest] = await Promise.all([
    actorFor('DISTRICT_CSR_NODAL_OFFICER'),
    actorFor('DEPARTMENT_SUBMITTER'),
    actorFor('COMPETENT_AUTHORITY'),
    actorFor('AUDITOR_READ_ONLY'),
    actorFor('SYSTEM_ADMIN'),
    actorFor('CORPORATE_USER', 'csr@damodar.demo'),
  ]);
  nodal = officer;
  others = [department, ...rest];
  company = rest[rest.length - 1];
  departmentId = department.departmentId!;
  const [block] = await getDb().select().from(schema.administrativeUnit).where(eq(schema.administrativeUnit.unitType, 'BLOCK')).limit(1);
  blockId = block.id;
});

afterAll(async () => {
  const db = getDb();
  const projects = [...createdProjects, '00000000-0000-0000-0000-000000000000'];
  const accounts = [...createdAccounts, '00000000-0000-0000-0000-000000000000'];
  const allocations = await db.select({id: schema.csrFundAllocation.id}).from(schema.csrFundAllocation).where(inArray(schema.csrFundAllocation.accountId, accounts));
  if (allocations.length) await db.delete(schema.csrFundRelease).where(inArray(schema.csrFundRelease.allocationId, allocations.map((a) => a.id)));
  await db.delete(schema.csrFundAllocation).where(inArray(schema.csrFundAllocation.accountId, accounts));
  await db.delete(schema.csrFundEntry).where(inArray(schema.csrFundEntry.accountId, accounts));
  await db.delete(schema.csrFundEntry).where(inArray(schema.csrFundEntry.projectId, projects));
  await db.delete(schema.csrFundAccount).where(inArray(schema.csrFundAccount.id, accounts));
  for (const table of [schema.financialReport, schema.milestone, schema.projectReview, schema.projectStatusHistory]) await db.delete(table).where(inArray(table.projectId, projects));
  await db.delete(schema.project).where(inArray(schema.project.id, projects));
  for (const id of [...createdProjects, ...createdAccounts]) await db.delete(schema.systemSetting).where(like(schema.systemSetting.key, `frozen.%.${id}`));
});

describe('adding a project directly', () => {
  it('approves and publishes it at once, and deducts the released money from the fund', async () => {
    const accountId = await newAccount(1_000_000);
    const id = await add('new', {targetBeneficiaries: 1_250});

    expect(await getProjectById(id)).toMatchObject({status: 'IMPLEMENTATION', approvedBudget: '500000.00', targetBeneficiaries: 1_250, approvedBy: nodal.id, isHistorical: true});
    expect(await debits(id)).toMatchObject([{accountId, amount: '200000.00', direction: 'DEBIT'}]);
    const {position} = await getFundDashboard(accountId);
    expect(position).toMatchObject({bankBalance: 800_000, totalReleased: 200_000, cumulativeReceived: 1_000_000});

    const [dashboard, projects, landing] = await Promise.all([getDcExecutiveData(), listAllProjects(), getPublicProjectRows()]);
    expect(dashboard.masterRegister.find((r) => r.id === id)).toMatchObject({sanctionedAmount: 500_000, fundsReleased: 200_000, targetBeneficiaries: 1_250});
    expect(projects.find((r) => r.id === id)).toMatchObject({sanctioned: 500_000, released: 200_000});
    expect(landing.some((r) => r.id === id)).toBe(true);
  });

  it('shows the landing page the money received so far, not the sanctioned amount', async () => {
    const accountId = await newAccount(1_000_000);
    await add('landing total', {sanctionedAmount: 700_000, releasedAmount: 300_000});
    expect((await getPublicStats()).fundTillDate).toBe(1_000_000);
    await recordFundCredit(nodal, {accountId, entryType: 'COMPANY_RECEIPT', amount: 250_000, transactionDate: '2024-07-01', bankReference: '000124', sourceName: `${TAG} company`, narration: 'x'});
    const {position} = await getFundDashboard(accountId);
    expect((await getPublicStats()).fundTillDate).toBe(1_250_000);
    expect(position!.cumulativeReceived).toBe(1_250_000);
  });

  it('refuses more than the fund holds, and saves nothing', async () => {
    await newAccount(150_000);
    await expect(createDirectProject(nodal, form('too much'))).rejects.toThrow(/Only ₹1,50,000 is left in the CSR fund/);
    const rows = await getDb().select({id: schema.project.id}).from(schema.project).where(eq(schema.project.title, `${TAG} too much`));
    expect(rows).toHaveLength(0);
  });

  it('is only for the nodal officer', async () => {
    const id = await add('roles', {releasedAmount: 0});
    const {version} = (await getDirectProject(id))!;
    for (const actor of others) {
      await expect(createDirectProject(actor, form('x')), actor.role).rejects.toThrow(NOBODY);
      await expect(updateDirectProject(actor, {...form('x'), id, version}), actor.role).rejects.toThrow(NOBODY);
      await expect(approveProjectNow(actor, {id, reference: null}), actor.role).rejects.toThrow(NOBODY);
      await expect(deleteProject(actor, id, 'x'), actor.role).rejects.toThrow(NOBODY);
    }
  });
});

describe('correcting a project added directly', () => {
  it('keeps one debit, equal to the released money', async () => {
    const accountId = await newAccount(1_000_000);
    const id = await add('edit');
    await save(id, 'edited', {releasedAmount: 350_000, sanctionedAmount: 600_000, progressBucket: 'COMPLETED'});
    expect(await getProjectById(id)).toMatchObject({title: `${TAG} edited`, status: 'COMPLETED', approvedBudget: '600000.00', estimatedBudget: '600000.00'});
    expect(await debits(id)).toMatchObject([{amount: '350000.00'}]);
    expect(await balance(accountId)).toBe(650_000);

    await save(id, 'edited', {releasedAmount: 0, sanctionedAmount: 600_000, progressBucket: 'COMPLETED'});
    expect(await debits(id)).toHaveLength(0);
    expect(await balance(accountId)).toBe(1_000_000);
  });

  it('refuses a form that was opened before a newer save, and more than the fund holds', async () => {
    const accountId = await newAccount(300_000);
    const id = await add('stale');
    const {version} = (await getDirectProject(id))!;
    await save(id, 'stale', {village: 'Dulmi'});
    await expect(updateDirectProject(nodal, {...form('stale'), id, version})).rejects.toThrow(/Someone changed this project/);
    await expect(save(id, 'stale', {releasedAmount: 400_000})).rejects.toThrow(/Only ₹1,00,000 is left/);
    expect(await getProjectById(id)).toMatchObject({village: 'Dulmi'});
    expect(await balance(accountId)).toBe(100_000);
  });

  it('follows a money record that is corrected on the project page, and never a partner report', async () => {
    const accountId = await newAccount(1_000_000);
    const id = await add('money page');
    const opened = (await getDirectProject(id))!;
    await correctRelease(id, 260_000);
    expect(await debits(id)).toMatchObject([{amount: '260000.00'}]);
    expect(await balance(accountId)).toBe(740_000);
    // The form that was open meanwhile still says 2,00,000 and must not put that back.
    await expect(updateDirectProject(nodal, {...form('money page'), id, version: opened.version})).rejects.toThrow(/Someone changed this project/);

    await getDb().insert(schema.financialReport).values({projectId: id, organizationId: company.organizationId, periodStart: '2025-01-01', periodEnd: '2025-03-31', fundsReleased: '900000', status: 'SUBMITTED', submittedBy: company.id});
    await correctRelease(id, 270_000);
    expect(await debits(id)).toMatchObject([{amount: '270000.00'}]);
  });

  it('leaves the fund alone when an older project without a debit gets another title', async () => {
    const accountId = await newAccount(1_000);
    const id = await add('older', {releasedAmount: 0});
    await getDb().update(schema.financialReport).set({fundsReleased: '400000', expenditureReported: '300000', expenditureVerified: null, status: 'SUBMITTED', periodStart: '2023-04-01', periodEnd: '2024-03-31'}).where(eq(schema.financialReport.projectId, id));
    const same = {releasedAmount: 400_000, expenditureVerified: 0};
    await save(id, 'older, renamed', same);
    expect(await getProjectById(id)).toMatchObject({title: `${TAG} older, renamed`});
    expect(await debits(id)).toHaveLength(0);
    expect(await reportOf(id)).toMatchObject({fundsReleased: '400000.00', expenditureReported: '300000.00', expenditureVerified: null, status: 'SUBMITTED', periodStart: '2023-04-01', periodEnd: '2024-03-31'});

    await save(id, 'older, renamed', {...same, releasedAmount: 400_600});
    expect(await debits(id)).toMatchObject([{amount: '600.00'}]);
    expect(await balance(accountId)).toBe(400);
  });

  it('takes released money from one place only', async () => {
    const accountId = await newAccount(0);
    const receipt = await recordFundCredit(nodal, {accountId, entryType: 'COMPANY_RECEIPT', amount: 900_000, transactionDate: '2024-07-01', bankReference: '000123', sourceName: `${TAG} company`, narration: 'x'});
    const sanction = (projectId: string) => allocateFund(nodal, {accountId, sourceEntryId: receipt.id, projectId, amount: 300_000, allocationReference: `${TAG}/A`, allocationDate: '2024-08-01', purpose: 'Test'});
    const paid = await add('paid here');
    await expect(sanction(paid)).rejects.toThrow(/deducted from its own page/);
    expect((await getFundDashboard(accountId)).projects.some((p) => p.id === paid)).toBe(false);

    const id = await add('paid there', {releasedAmount: 0});
    const allocation = await sanction(id);
    await expect(save(id, 'paid there', {releasedAmount: 10_000})).rejects.toThrow(/sanctioned under Funds/);
    await releaseFund(nodal, {accountId, allocationId: allocation.id, amount: 250_000, releaseDate: '2024-09-01', instalmentNumber: 1, paymentReference: 'x'});
    // The release shows on every screen, and saving the form again does not deduct it a second time.
    const [dashboard, projects] = await Promise.all([getDcExecutiveData(), listAllProjects()]);
    expect(dashboard.masterRegister.find((r) => r.id === id)?.fundsReleased).toBe(250_000);
    expect(projects.find((r) => r.id === id)?.released).toBe(250_000);
    expect((await getDirectProject(id))!).toMatchObject({releasedAmount: 250_000, deducted: 0, hasSanction: true});
    await save(id, 'paid there', {releasedAmount: 250_000, village: 'Dulmi'});
    expect(await debits(id)).toHaveLength(0);
    expect(await balance(accountId)).toBe(450_000);
  });

  it('leaves its passbook entry to the project', async () => {
    await newAccount(1_000_000);
    const [entry] = await debits(await add('entry'));
    await expect(deleteFundEntry(nodal, {entryId: entry.id, reason: 'x'})).rejects.toThrow();
    await expect(updateFundEntry(nodal, {entryId: entry.id, amount: 1, transactionDate: '2024-07-02', bankReference: null, sourceName: 'x', organizationId: null, narration: 'x'})).rejects.toThrow();
    expect(await debits(entry.projectId!)).toHaveLength(1);
  });

  it('waits while the project or the bank account is frozen', async () => {
    const accountId = await newAccount(1_000_000);
    const id = await add('frozen');
    await freezeProject(nodal, id, 'x');
    await expect(save(id, 'frozen', {village: 'x'})).rejects.toThrow(FROZEN);
    await unfreezeProject(nodal, id);

    await freezeFundRecord(nodal, 'fund_account', accountId, 'Year closed');
    await expect(save(id, 'frozen', {releasedAmount: 250_000})).rejects.toThrow(FROZEN);
    await expect(createDirectProject(nodal, form('frozen too'))).rejects.toThrow(FROZEN);
    await expect(deleteProject(nodal, id, 'x')).rejects.toThrow(FROZEN);
    await save(id, 'frozen', {village: 'Dulmi'});
    await unfreezeFundRecord(nodal, 'fund_account', accountId);
    expect(await getProjectById(id)).toMatchObject({village: 'Dulmi'});
    expect(await balance(accountId)).toBe(800_000);
  });
});

describe('the day the money was released', () => {
  const listed = async (id: string) => (await listAllProjects()).find((r) => r.id === id);

  it('is the date of the debit, and shows in the form and the projects list', async () => {
    await newAccount(1_000_000);
    const id = await add('dated', {releasedDate: '2024-08-15'});
    expect(await debits(id)).toMatchObject([{transactionDate: '2024-08-15'}]);
    expect(await reportOf(id)).toMatchObject({periodStart: '2024-06-01', periodEnd: '2024-08-15'});
    expect(await getDirectProject(id)).toMatchObject({releasedDate: '2024-08-15'});
    expect(await listed(id)).toMatchObject({releasedDate: '2024-08-15'});

    await save(id, 'dated', {releasedDate: '2024-09-20'});
    expect(await debits(id)).toMatchObject([{transactionDate: '2024-09-20', amount: '200000.00'}]);
    expect(await reportOf(id)).toMatchObject({periodEnd: '2024-09-20'});
  });

  it('is the sanction date when left blank, and unknown when nothing was released', async () => {
    await newAccount(1_000_000);
    const blank = await add('blank date');
    expect(await debits(blank)).toMatchObject([{transactionDate: '2024-06-01'}]);
    expect(await listed(blank)).toMatchObject({releasedDate: '2024-06-01'});
    // The officer never typed a date, so correcting the sanction date moves the release with it.
    const {releasedDate} = (await getDirectProject(blank))!;
    expect(releasedDate).toBe('');
    await save(blank, 'blank date', {sanctionLetterDate: '2024-06-10'});
    expect(await debits(blank)).toMatchObject([{transactionDate: '2024-06-10'}]);
    expect(await reportOf(blank)).toMatchObject({periodStart: '2024-06-10', periodEnd: '2024-06-10'});
    const unpaid = await add('unpaid', {releasedAmount: 0, releasedDate: '2024-08-15'});
    expect(await getDirectProject(unpaid)).toMatchObject({releasedDate: ''});
    expect(await listed(unpaid)).toMatchObject({released: 0, releasedDate: null});
  });

  it('is not guessed from the period of an older money record', async () => {
    await newAccount(1_000);
    const id = await add('older dates', {releasedAmount: 0});
    await getDb().update(schema.financialReport).set({fundsReleased: '400000', periodStart: '2024-06-01', periodEnd: '2024-12-18'}).where(eq(schema.financialReport.projectId, id));
    expect(await getDirectProject(id)).toMatchObject({releasedAmount: 400_000, releasedDate: '', deducted: 0});
    expect(await listed(id)).toMatchObject({released: 400_000, releasedDate: null});
    await save(id, 'older dates', {releasedAmount: 400_000, village: 'Dulmi'});
    expect(await reportOf(id)).toMatchObject({periodEnd: '2024-12-18'});
    expect(await debits(id)).toHaveLength(0);
  });

  it('stays when the amount is corrected on the project page', async () => {
    await newAccount(1_000_000);
    const id = await add('kept date', {releasedDate: '2024-08-15'});
    await correctRelease(id, 260_000);
    expect(await debits(id)).toMatchObject([{amount: '260000.00', transactionDate: '2024-08-15'}]);
  });

  it('cannot be before the sanction or in the future', () => {
    const errorsFor = (patch: Partial<DirectProject>) => DirectProjectSchema.safeParse(form('dates', patch)).error?.issues.map((i) => [i.path.join('.'), i.message]) ?? [];
    expect(errorsFor({releasedDate: '2024-05-31'})).toEqual([['releasedDate', 'This is before the sanction date']]);
    expect(errorsFor({releasedDate: '2999-01-01'})).toEqual([['releasedDate', 'This date has not come yet']]);
    expect(errorsFor({releasedDate: '2024-06-01'})).toEqual([]);
    expect(errorsFor({releasedDate: '2024-05-31', releasedAmount: 0})).toEqual([]);
  });
});

describe('deleting a project added directly', () => {
  it('returns its money to the fund and leaves every list', async () => {
    const accountId = await newAccount(1_000_000);
    const id = await add('delete');
    await deleteProject(nodal, id, 'Added twice');
    expect(await debits(id)).toHaveLength(0);
    expect(await balance(accountId)).toBe(1_000_000);
    const [dashboard, projects, landing] = await Promise.all([getDcExecutiveData(), listAllProjects(), getPublicProjectRows()]);
    expect(JSON.stringify([dashboard, projects, landing])).not.toContain(id);
  });
});

describe('approving a proposal at once', () => {
  it('publishes it in one step, once', async () => {
    const [proposal] = await getDb()
      .insert(schema.project)
      .values({title: `${TAG} proposal`, slug: `${TAG}-proposal`.toLowerCase(), referenceNumber: `${TAG}-P`, sector: 'EDUCATION', departmentId, blockId, needStatement: 'x', estimatedBudget: '90000', status: 'SUBMITTED', createdBy: others[0].id})
      .returning();
    createdProjects.push(proposal.id);
    await approveProjectNow(nodal, {id: proposal.id, reference: 'DC/9'});
    expect(await getProjectById(proposal.id)).toMatchObject({status: 'PUBLISHED', approvedBudget: '90000.00', approvalReference: 'DC/9', approvedBy: nodal.id});
    await expect(approveProjectNow(nodal, {id: proposal.id, reference: null})).rejects.toThrow(/already approved/);
  });
});
