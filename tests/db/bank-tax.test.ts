import {afterAll, beforeAll, describe, expect, it, vi} from 'vitest';
import {eq, inArray} from 'drizzle-orm';
import {TAX_DEDUCTION} from '@/lib/fund-labels';
import type {Actor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {recordBankTax} from '@/server/services/bank-tax';
import {getDcExecutiveData} from '@/server/services/dc-dashboard';
import {deleteFundEntry, freezeFundRecord, unfreezeFundRecord, updateFundEntry} from '@/server/services/fund-admin';
import {buildFundReport} from '@/server/services/fund-report';
import {allocateFund, createFundAccount, getFundDashboard, recordFundCredit} from '@/server/services/funds';
import {getPublicStats} from '@/server/services/public';
import {createDirectProject} from '@/server/services/direct-projects';
import {actorFor, directProject} from './fixtures';

// Outside a Next.js request there is no cache to read through.
vi.mock('next/cache', () => ({unstable_cache: <T>(read: T) => read, revalidateTag: vi.fn(), updateTag: vi.fn(), revalidatePath: vi.fn()}));

const TAG = `bank-tax-${process.pid}`;
const accounts: string[] = [];
const projects: string[] = [];
let nodal: Actor;
let others: Actor[];
let place: {departmentId: string; blockId: string};

async function newAccount(openingBalance: number): Promise<string> {
  const a = await createFundAccount(nodal, {accountName: `${TAG} account`, bankName: 'Test Bank', openingBalance, openingBalanceDate: '2024-04-01'});
  accounts.push(a.id);
  return a.id;
}

const interest = (accountId: string, amount: number) =>
  recordFundCredit(nodal, {accountId, entryType: 'INTEREST_CREDIT', amount, transactionDate: '2024-06-30', bankReference: `${TAG}-INT`, sourceName: '', narration: 'Interest'});
const tax = (accountId: string, amount: number, actor: Actor = nodal) => recordBankTax(actor, {accountId, amount, transactionDate: '2024-06-30', bankReference: null, narration: null});
const positionOf = async (accountId: string) => (await getFundDashboard(accountId)).position!;
const patch = (entryId: string, amount: number) => ({entryId, amount, transactionDate: '2024-07-01', bankReference: null, sourceName: 'Bank tax (TDS)', organizationId: null, narration: 'Corrected'});

beforeAll(async () => {
  const [officer, department, ...rest] = await Promise.all([
    actorFor('DISTRICT_CSR_NODAL_OFFICER'),
    actorFor('DEPARTMENT_SUBMITTER'),
    actorFor('COMPETENT_AUTHORITY'),
    actorFor('AUDITOR_READ_ONLY'),
    actorFor('CORPORATE_USER', 'csr@damodar.demo'),
  ]);
  nodal = officer;
  others = [department, ...rest];
  const [block] = await getDb().select().from(schema.administrativeUnit).where(eq(schema.administrativeUnit.unitType, 'BLOCK')).limit(1);
  place = {departmentId: department.departmentId!, blockId: block.id};
});

afterAll(async () => {
  const db = getDb();
  if (accounts.length) {
    await db.delete(schema.csrFundAllocation).where(inArray(schema.csrFundAllocation.accountId, accounts));
    await db.delete(schema.csrFundEntry).where(inArray(schema.csrFundEntry.accountId, accounts));
    await db.delete(schema.csrFundAccount).where(inArray(schema.csrFundAccount.id, accounts));
  }
  if (projects.length) {
    for (const table of [schema.financialReport, schema.milestone, schema.projectReview, schema.projectStatusHistory]) await db.delete(table).where(inArray(table.projectId, projects));
    await db.delete(schema.project).where(inArray(schema.project.id, projects));
  }
});

describe('tax taken by the bank', () => {
  it('lowers the total fund, the bank balance and the remaining fund by the same amount, on every page', async () => {
    const accountId = await newAccount(1_000_000);
    await interest(accountId, 50_000);
    const entry = await tax(accountId, 5_000);

    expect(entry).toMatchObject({entryType: TAX_DEDUCTION, direction: 'DEBIT', amount: '5000.00'});
    expect(await positionOf(accountId)).toMatchObject({cumulativeReceived: 1_045_000, bankBalance: 1_045_000, availableForAllocation: 1_045_000, interestCredits: 50_000, taxDeducted: 5_000, totalReleased: 0});
    expect((await getPublicStats()).fundTillDate).toBe(1_045_000);
    expect((await getDcExecutiveData()).fundDashboard.position).toMatchObject({cumulativeReceived: 1_045_000, bankBalance: 1_045_000});
  });

  it('keeps total fund less released money equal to the bank balance', async () => {
    const accountId = await newAccount(1_000_000);
    await tax(accountId, 5_000);
    const {id} = await createDirectProject(nodal, directProject({title: `${TAG} project`, ...place, sanctionedAmount: 500_000, releasedAmount: 200_000}));
    projects.push(id);
    const p = await positionOf(accountId);
    expect(p).toMatchObject({cumulativeReceived: 995_000, totalReleased: 200_000, bankBalance: 795_000});
    expect(p.cumulativeReceived - p.totalReleased).toBe(p.bankBalance);
  });

  it('is money out in the downloaded passbook', async () => {
    const accountId = await newAccount(1_000);
    await tax(accountId, 100);
    const report = buildFundReport(await getFundDashboard(accountId), 'ledger');
    expect(report.rows.at(-1)).toMatchObject({type: 'Bank tax deducted', moneyIn: null, moneyOut: 100, balance: 900});
  });

  it('can be corrected and deleted, and the totals follow', async () => {
    const accountId = await newAccount(10_000);
    const entry = await tax(accountId, 1_000);
    await updateFundEntry(nodal, patch(entry.id, 1_500));
    expect(await positionOf(accountId)).toMatchObject({cumulativeReceived: 8_500, bankBalance: 8_500, taxDeducted: 1_500});
    await updateFundEntry(nodal, patch(entry.id, 200));
    expect(await positionOf(accountId)).toMatchObject({bankBalance: 9_800});
    await deleteFundEntry(nodal, {entryId: entry.id, reason: 'Entered twice'});
    expect(await positionOf(accountId)).toMatchObject({cumulativeReceived: 10_000, bankBalance: 10_000, taxDeducted: 0});
  });

  it('is recorded even when all the money is sanctioned, but never beyond the bank balance', async () => {
    const accountId = await newAccount(0);
    const receipt = await interest(accountId, 10_000);
    const {id} = await createDirectProject(nodal, directProject({title: `${TAG} sanctioned`, ...place, sanctionedAmount: 10_000, releasedAmount: 0}));
    projects.push(id);
    await allocateFund(nodal, {accountId, sourceEntryId: receipt.id, projectId: id, amount: 10_000, allocationReference: `${TAG}/A`, allocationDate: '2024-08-01', purpose: 'Test'});

    const entry = await tax(accountId, 1_000);
    expect(await positionOf(accountId)).toMatchObject({bankBalance: 9_000, reserved: 10_000, availableForAllocation: -1_000});
    await expect(tax(accountId, 9_001)).rejects.toThrow(/bank balance is only ₹9,000/);
    await expect(updateFundEntry(nodal, patch(entry.id, 10_001))).rejects.toThrow(/bank balance is only ₹9,000/);
    await updateFundEntry(nodal, patch(entry.id, 10_000));
    expect((await positionOf(accountId)).bankBalance).toBe(0);
  });

  it('cannot pay for a project, and refuses a date before the opening balance or an empty amount', async () => {
    const accountId = await newAccount(1_000);
    const entry = await tax(accountId, 100);
    expect((await getFundDashboard(accountId)).sources.some((s) => s.id === entry.id)).toBe(false);
    await expect(recordBankTax(nodal, {accountId, amount: 10, transactionDate: '2024-03-31', bankReference: null, narration: null})).rejects.toThrow(/opening balance date/);
    await expect(tax(accountId, 0)).rejects.toThrow(/greater than zero/);
    await expect(tax(accountId, Number.NaN)).rejects.toThrow(/greater than zero/);
  });

  it('does not stop a new project that takes no money, and says why a deposit cannot be deleted', async () => {
    const accountId = await newAccount(0);
    const deposit = await interest(accountId, 10_000);
    await tax(accountId, 1_000);
    await expect(deleteFundEntry(nodal, {entryId: deposit.id, reason: 'x'})).rejects.toThrow(/Only ₹9,000 is free.*deducted as tax/);
    await tax(accountId, 9_000);
    const {id} = await createDirectProject(nodal, directProject({title: `${TAG} unpaid`, ...place, sanctionedAmount: 500, releasedAmount: 0}));
    projects.push(id);
    expect((await positionOf(accountId)).bankBalance).toBe(0);
  });

  it('is only for the nodal officer, and not for a frozen ledger', async () => {
    const accountId = await newAccount(1_000);
    for (const actor of others) await expect(tax(accountId, 10, actor), actor.role).rejects.toThrow(/do not have permission/);
    await freezeFundRecord(nodal, 'fund_account', accountId, 'Year closed');
    await expect(tax(accountId, 10)).rejects.toThrow(/is frozen/);
    await unfreezeFundRecord(nodal, 'fund_account', accountId);
    expect((await positionOf(accountId)).bankBalance).toBe(1_000);
  });
});
