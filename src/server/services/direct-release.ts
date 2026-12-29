import 'server-only';
import {and, desc, eq, inArray, sql} from 'drizzle-orm';
import {DIRECT_RELEASE, RELEASE_TYPES} from '@/lib/fund-labels';
import {formatINR, todayIST} from '@/lib/format';
import {diffRecord} from '@/lib/record-diff';
import {UserFacingError} from '../action';
import {audit} from '../audit';
import type {Actor} from '../authz';
import {schema, type Tx} from '../db';
import {assertNotFrozen} from './freeze';
import {balanceInTx, reservedInTx} from './funds';

/*
 * A project added directly by an officer carries its released money with it. That money leaves the district
 * CSR fund, so each such project has at most one debit in the bank ledger, and it moves with the released amount.
 */

type Project = typeof schema.project.$inferSelect;

export interface DirectLedger {
  account: typeof schema.csrFundAccount.$inferSelect | null;
  entry: typeof schema.csrFundEntry.$inferSelect | null;
}

const debitOf = (projectId: string) => and(eq(schema.csrFundEntry.projectId, projectId), eq(schema.csrFundEntry.entryType, DIRECT_RELEASE));
const toPaise = (value: number) => Math.round(value * 100) / 100;

/**
 * Locks the bank account and the project's debit. Call it before locking the project: every money service
 * takes the account first, so two of them can never wait for each other.
 */
export async function lockDirectLedger(tx: Tx, projectId?: string): Promise<DirectLedger> {
  const [known] = projectId ? await tx.select({accountId: schema.csrFundEntry.accountId}).from(schema.csrFundEntry).where(debitOf(projectId)).limit(1) : [];
  const [account] = await tx
    .select()
    .from(schema.csrFundAccount)
    .where(known ? eq(schema.csrFundAccount.id, known.accountId) : eq(schema.csrFundAccount.isActive, true))
    .orderBy(desc(schema.csrFundAccount.createdAt))
    .limit(1)
    .for('update');
  const [entry] = account && projectId ? await tx.select().from(schema.csrFundEntry).where(debitOf(projectId)).limit(1).for('update') : [];
  return {account: account ?? null, entry: entry ?? null};
}

/** The same lock for services that handle every kind of project. Null when the project was not added directly. */
export async function lockLedgerIfDirect(tx: Tx, projectId: string): Promise<DirectLedger | null> {
  const [p] = await tx.select({isHistorical: schema.project.isHistorical}).from(schema.project).where(eq(schema.project.id, projectId));
  return p?.isHistorical ? lockDirectLedger(tx, projectId) : null;
}

/** Money the passbook shows as released to the project, whichever way it was entered. */
export async function releasedInLedger(tx: Tx, projectId: string): Promise<number> {
  const [row] = await tx
    .select({v: sql<string>`coalesce(sum(${schema.csrFundEntry.amount}),0)`})
    .from(schema.csrFundEntry)
    .where(and(eq(schema.csrFundEntry.projectId, projectId), inArray(schema.csrFundEntry.entryType, [...RELEASE_TYPES])));
  return Number(row?.v ?? 0);
}

/** The same payment must not be entered both here and as a release against a sanction. */
async function assertNoSanction(tx: Tx, projectId: string): Promise<void> {
  const [sanction] = await tx
    .select({reference: schema.csrFundAllocation.allocationReference})
    .from(schema.csrFundAllocation)
    .where(eq(schema.csrFundAllocation.projectId, projectId))
    .limit(1);
  if (sanction) throw new UserFacingError(`Money for this project is sanctioned under Funds (${sanction.reference}). Record the release there.`);
}

async function assertFundCovers(tx: Tx, account: NonNullable<DirectLedger['account']>, more: number): Promise<void> {
  const left = (await balanceInTx(tx, account)) - (await reservedInTx(tx, account.id));
  if (more > left) {
    throw new UserFacingError(`Only ${formatINR(Math.max(0, left))} is left in the CSR fund. Add the deposit first, or enter a smaller released amount.`);
  }
}

/**
 * Moves the project's debit by the change in its released money. Money released before the project was entered
 * here has no debit, so correcting other details of such a project never touches the fund. `on` is the day the
 * money was released; without it the debit keeps its date.
 */
export async function settleDirectRelease(tx: Tx, actor: Actor, {account, entry}: DirectLedger, project: Project, change: {from: number; to: number; on?: string}): Promise<void> {
  const current = Number(entry?.amount ?? 0);
  const due = toPaise(Math.max(0, current + change.to - change.from));
  if (due === 0 && !entry) return;
  if (!account) throw new UserFacingError('Add the district bank account under Funds first. Released money is deducted from it.');

  const next = {
    amount: due.toFixed(2),
    transactionDate: change.on ?? entry?.transactionDate ?? project.sanctionLetterDate ?? todayIST(),
    bankReference: project.approvalReference?.slice(0, 120) ?? null,
  };
  const changes = diffRecord(entry ?? {}, next);
  if (entry && changes.fields.length === 0) return;
  await assertNotFrozen('fund_account', account.id, tx);
  if (entry) await assertNotFrozen('fund_entry', entry.id, tx);
  if (due > current) {
    await assertNoSanction(tx, project.id);
    await assertFundCovers(tx, account, toPaise(due - current));
  }

  const entryId = await writeDebit(tx, actor, account.id, entry?.id ?? null, project, due, next);
  await audit(
    actor,
    {
      action: 'fund.direct_release',
      targetType: 'csr_fund_entry',
      targetId: entryId,
      summary: `${project.referenceNumber}: ${due < current ? `${formatINR(current - due)} returned to` : due > current ? `${formatINR(due - current)} deducted from` : 'entry corrected in'} the district CSR fund`,
      before: entry ? changes.before : undefined,
      after: changes.after,
    },
    tx,
  );
}

async function writeDebit(
  tx: Tx,
  actor: Actor,
  accountId: string,
  entryId: string | null,
  project: Project,
  due: number,
  next: {amount: string; transactionDate: string; bankReference: string | null},
): Promise<string> {
  if (entryId) {
    if (due === 0) await tx.delete(schema.csrFundEntry).where(eq(schema.csrFundEntry.id, entryId));
    else await tx.update(schema.csrFundEntry).set(next).where(eq(schema.csrFundEntry.id, entryId));
    return entryId;
  }
  const [row] = await tx
    .insert(schema.csrFundEntry)
    .values({
      ...next,
      accountId,
      entryType: DIRECT_RELEASE,
      direction: 'DEBIT',
      sourceName: 'District CSR Fund Release',
      projectId: project.id,
      narration: `Released to ${project.referenceNumber}${project.financialYear ? `, FY ${project.financialYear}` : ''}.`,
      createdBy: actor.id,
    })
    .returning({id: schema.csrFundEntry.id});
  return row.id;
}
