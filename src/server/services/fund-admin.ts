import 'server-only';
import {and, eq, lt, notInArray, sql} from 'drizzle-orm';
import {diffRecord} from '@/lib/record-diff';
import {formatINR} from '@/lib/format';
import {DIRECT_RELEASE, TAX_DEDUCTION} from '@/lib/fund-labels';
import {UserFacingError} from '../action';
import {audit} from '../audit';
import type {Actor} from '../authz';
import {schema, withTransaction, type Tx} from '../db';
import {assertPermission} from '../rbac';
import {assertBankHolds} from './bank-tax';
import {assertNotFrozen, clearFreeze, holdOpenProject, storeFreeze} from './freeze';
import {balanceInTx, lockAccount, reservedInTx} from './funds';

/*
 * Corrections to the district CSR bank ledger. Each one locks the account first, so balances are checked
 * against settled numbers, and writes the earlier values to the audit trail.
 */

type Account = typeof schema.csrFundAccount.$inferSelect;
type Entry = typeof schema.csrFundEntry.$inferSelect;

/** Entries an officer types in by hand. Releases and reversals follow from other records. */
const EDITABLE_TYPES = ['COMPANY_RECEIPT', 'INTEREST_CREDIT', 'LEGACY_RECEIPT', 'OTHER_RECEIPT', TAX_DEDUCTION];

/** Entries about earlier years. They may be dated before the opening balance. */
const UNDATED_TYPES = ['LEGACY_RECEIPT', DIRECT_RELEASE];

const FOLLOWS_PROJECT = 'This deduction follows a project. Change or delete that project under Projects.';

async function lockEntry(tx: Tx, id: string): Promise<{account: Account; entry: Entry}> {
  const [found] = await tx.select({accountId: schema.csrFundEntry.accountId}).from(schema.csrFundEntry).where(eq(schema.csrFundEntry.id, id));
  if (!found) throw new UserFacingError('Fund entry not found.');
  const account = await lockAccount(tx, found.accountId);
  const [entry] = await tx.select().from(schema.csrFundEntry).where(eq(schema.csrFundEntry.id, id)).for('update');
  if (!entry) throw new UserFacingError('Fund entry not found.');
  return {account, entry};
}

/** Refuses a change that takes out money which is already promised to projects. */
async function assertCovers(tx: Tx, account: Account, change: number) {
  if (change >= 0) return;
  const available = (await balanceInTx(tx, account)) - (await reservedInTx(tx, account.id));
  if (available + change < 0) {
    throw new UserFacingError(`Only ${formatINR(Math.max(0, available))} is free in this ledger. The rest is already sanctioned, paid out or deducted as tax.`);
  }
}

const submissionOf = async (tx: Tx, entryId: string) =>
  (await tx.select().from(schema.csrFundSubmission).where(eq(schema.csrFundSubmission.ledgerEntryId, entryId)).for('update'))[0] ?? null;

export interface FundEntryPatch {
  entryId: string;
  amount: number;
  transactionDate: string;
  bankReference: string | null;
  sourceName: string;
  organizationId: string | null;
  narration: string;
}

export async function updateFundEntry(actor: Actor, input: FundEntryPatch): Promise<void> {
  assertPermission(actor.role, 'fund.manage');
  await withTransaction(async (tx) => {
    const {account, entry} = await lockEntry(tx, input.entryId);
    await assertNotFrozen('fund_entry', entry.id, tx);
    if (entry.entryType === DIRECT_RELEASE) throw new UserFacingError(FOLLOWS_PROJECT);
    if (!EDITABLE_TYPES.includes(entry.entryType)) throw new UserFacingError('This entry follows a project release. Delete it and record the release again.');
    if (await submissionOf(tx, entry.id)) {
      throw new UserFacingError('This entry comes from a company submission. Delete it to send the submission back for review, then approve the corrected one.');
    }
    if (entry.entryType !== 'LEGACY_RECEIPT' && input.transactionDate < account.openingBalanceDate) {
      throw new UserFacingError('The date cannot be earlier than the opening balance date of the account.');
    }
    if (entry.entryType === 'INTEREST_CREDIT' && !input.bankReference) throw new UserFacingError('Enter the passbook reference for this interest credit.');

    const [used] = await tx
      .select({v: sql<string>`coalesce(sum(${schema.csrFundAllocation.amount}),0)`})
      .from(schema.csrFundAllocation)
      .where(and(eq(schema.csrFundAllocation.sourceEntryId, entry.id), eq(schema.csrFundAllocation.status, 'ACTIVE')));
    const sanctioned = Number(used?.v ?? 0);
    if (input.amount < sanctioned) throw new UserFacingError(`${formatINR(sanctioned)} of this receipt is already sanctioned, so the amount cannot be lower.`);
    if (entry.entryType === TAX_DEDUCTION) await assertBankHolds(tx, account, input.amount - Number(entry.amount));
    else await assertCovers(tx, account, input.amount - Number(entry.amount));

    const takesCompany = entry.entryType === 'COMPANY_RECEIPT' || entry.entryType === 'LEGACY_RECEIPT';
    const organizationId = takesCompany ? input.organizationId : null;
    let sourceName = input.sourceName;
    if (organizationId) {
      const [org] = await tx.select().from(schema.organization).where(eq(schema.organization.id, organizationId));
      if (!org || org.kind !== 'CORPORATE') throw new UserFacingError('Choose a valid company.');
      sourceName = org.legalName;
    }
    if (!sourceName) throw new UserFacingError('Enter the company or source name.');

    const next = {
      amount: String(input.amount),
      transactionDate: input.transactionDate,
      bankReference: input.bankReference,
      sourceName,
      organizationId,
      narration: input.narration,
    };
    const changes = diffRecord(entry, next);
    if (changes.fields.length === 0) return;
    await tx.update(schema.csrFundEntry).set(next).where(eq(schema.csrFundEntry.id, entry.id));
    await audit(
      actor,
      {
        action: 'fund.entry.edit',
        targetType: 'csr_fund_entry',
        targetId: entry.id,
        summary: `${sourceName}: fund entry edited (${changes.fields.length} field(s))`,
        before: changes.before,
        after: changes.after,
      },
      tx,
    );
  });
}

/** Deletes a ledger entry. A release goes with it; a company submission returns to the review queue. */
export async function deleteFundEntry(actor: Actor, input: {entryId: string; reason: string}): Promise<void> {
  assertPermission(actor.role, 'fund.manage');
  await withTransaction(async (tx) => {
    const {account, entry} = await lockEntry(tx, input.entryId);
    await assertNotFrozen('fund_entry', entry.id, tx);
    if (entry.entryType === DIRECT_RELEASE) throw new UserFacingError(FOLLOWS_PROJECT);
    if (entry.projectId) await holdOpenProject(tx, entry.projectId);

    const [sanction] = await tx
      .select({reference: schema.csrFundAllocation.allocationReference})
      .from(schema.csrFundAllocation)
      .where(eq(schema.csrFundAllocation.sourceEntryId, entry.id))
      .limit(1);
    if (sanction) throw new UserFacingError(`This receipt pays for sanction ${sanction.reference}. Delete that sanction first.`);
    const [reversal] = await tx.select({id: schema.csrFundEntry.id}).from(schema.csrFundEntry).where(eq(schema.csrFundEntry.reversalOfId, entry.id)).limit(1);
    if (reversal) throw new UserFacingError('Another entry reverses this one. Delete the reversal first.');
    if (entry.direction === 'CREDIT') await assertCovers(tx, account, -Number(entry.amount));

    const submission = await submissionOf(tx, entry.id);
    if (submission) {
      await tx
        .update(schema.csrFundSubmission)
        .set({status: 'PENDING', ledgerEntryId: null, reviewedBy: null, reviewedAt: null, reviewComment: null})
        .where(eq(schema.csrFundSubmission.id, submission.id));
    }
    await tx.delete(schema.csrFundRelease).where(eq(schema.csrFundRelease.ledgerEntryId, entry.id));
    await tx.delete(schema.csrFundEntry).where(eq(schema.csrFundEntry.id, entry.id));
    await audit(
      actor,
      {
        action: 'fund.entry.delete',
        targetType: 'csr_fund_entry',
        targetId: entry.id,
        summary: `${entry.sourceName ?? entry.entryType}: ${formatINR(entry.amount)} entry of ${entry.transactionDate} deleted. ${input.reason}`,
        before: entry,
        after: {reason: input.reason, submissionReturnedToReview: submission?.id ?? null},
      },
      tx,
    );
  });
}

/** Deletes a sanction from which nothing has been released. */
export async function deleteFundAllocation(actor: Actor, input: {allocationId: string; reason: string}): Promise<void> {
  assertPermission(actor.role, 'fund.manage');
  await withTransaction(async (tx) => {
    const [found] = await tx.select().from(schema.csrFundAllocation).where(eq(schema.csrFundAllocation.id, input.allocationId));
    if (!found) throw new UserFacingError('Sanction not found.');
    await lockAccount(tx, found.accountId);
    await holdOpenProject(tx, found.projectId);
    const [release] = await tx.select({id: schema.csrFundRelease.id}).from(schema.csrFundRelease).where(eq(schema.csrFundRelease.allocationId, found.id)).limit(1);
    if (release) throw new UserFacingError('Money has been released from this sanction. Delete those release entries in the passbook first.');
    await tx.delete(schema.csrFundAllocation).where(eq(schema.csrFundAllocation.id, found.id));
    await audit(
      actor,
      {
        action: 'fund.allocation.delete',
        targetType: 'csr_fund_allocation',
        targetId: found.id,
        summary: `Sanction ${found.allocationReference} of ${formatINR(found.amount)} deleted. ${input.reason}`,
        before: found,
        after: {reason: input.reason},
      },
      tx,
    );
  });
}

export interface FundAccountPatch {
  accountId: string;
  accountName: string;
  bankName: string;
  branchName: string | null;
  maskedAccountNumber: string | null;
  openingBalance: number;
  openingBalanceDate: string;
}

export async function updateFundAccount(actor: Actor, input: FundAccountPatch): Promise<void> {
  assertPermission(actor.role, 'fund.manage');
  await withTransaction(async (tx) => {
    const account = await lockAccount(tx, input.accountId);
    await assertCovers(tx, account, input.openingBalance - Number(account.openingBalance));
    if (input.openingBalanceDate > account.openingBalanceDate) {
      const [earlier] = await tx
        .select({date: schema.csrFundEntry.transactionDate})
        .from(schema.csrFundEntry)
        .where(
          and(
            eq(schema.csrFundEntry.accountId, account.id),
            notInArray(schema.csrFundEntry.entryType, UNDATED_TYPES),
            lt(schema.csrFundEntry.transactionDate, input.openingBalanceDate),
          ),
        )
        .limit(1);
      if (earlier) throw new UserFacingError(`The passbook has an entry on ${earlier.date}, so the opening date cannot be later than that.`);
    }
    const next = {
      accountName: input.accountName,
      bankName: input.bankName,
      branchName: input.branchName,
      maskedAccountNumber: input.maskedAccountNumber,
      openingBalance: String(input.openingBalance),
      openingBalanceDate: input.openingBalanceDate,
    };
    const changes = diffRecord(account, next);
    if (changes.fields.length === 0) return;
    await tx.update(schema.csrFundAccount).set(next).where(eq(schema.csrFundAccount.id, account.id));
    await audit(
      actor,
      {
        action: 'fund.account.edit',
        targetType: 'csr_fund_account',
        targetId: account.id,
        summary: `${next.accountName}: bank account edited (${changes.fields.length} field(s))`,
        before: changes.before,
        after: changes.after,
      },
      tx,
    );
  });
}

/** Deletes a bank account that holds no records. */
export async function deleteFundAccount(actor: Actor, input: {accountId: string; reason: string}): Promise<void> {
  assertPermission(actor.role, 'fund.manage');
  await withTransaction(async (tx) => {
    const account = await lockAccount(tx, input.accountId);
    const [entry] = await tx.select({id: schema.csrFundEntry.id}).from(schema.csrFundEntry).where(eq(schema.csrFundEntry.accountId, account.id)).limit(1);
    const [allocation] = await tx.select({id: schema.csrFundAllocation.id}).from(schema.csrFundAllocation).where(eq(schema.csrFundAllocation.accountId, account.id)).limit(1);
    const [reconciliation] = await tx.select({id: schema.csrFundReconciliation.id}).from(schema.csrFundReconciliation).where(eq(schema.csrFundReconciliation.accountId, account.id)).limit(1);
    if (entry || allocation) throw new UserFacingError('This account still has passbook entries or sanctions. Delete those first.');
    if (reconciliation) throw new UserFacingError('This account has bank reconciliations on record, so it cannot be deleted.');
    await tx.update(schema.csrFundSubmission).set({accountId: null}).where(eq(schema.csrFundSubmission.accountId, account.id));
    await tx.delete(schema.csrFundAccount).where(eq(schema.csrFundAccount.id, account.id));
    await audit(
      actor,
      {
        action: 'fund.account.delete',
        targetType: 'csr_fund_account',
        targetId: account.id,
        summary: `${account.accountName} deleted. ${input.reason}`,
        before: account,
        after: {reason: input.reason},
      },
      tx,
    );
  });
}

export type FundFreezeTarget = 'fund_entry' | 'fund_account';

/** Locks the record that is frozen or unfrozen and returns a label for the audit trail. */
async function lockFreezeTarget(tx: Tx, target: FundFreezeTarget, id: string): Promise<string> {
  if (target === 'fund_entry') {
    const {entry} = await lockEntry(tx, id);
    return `${entry.sourceName ?? entry.entryType}, ${formatINR(entry.amount)}`;
  }
  // Not lockAccount: that refuses a frozen ledger, which is exactly what unfreezing has to open.
  const [account] = await tx.select().from(schema.csrFundAccount).where(eq(schema.csrFundAccount.id, id)).for('update');
  if (!account) throw new UserFacingError('Bank account not found.');
  return account.accountName;
}

export async function freezeFundRecord(actor: Actor, target: FundFreezeTarget, id: string, reason: string): Promise<void> {
  assertPermission(actor.role, 'fund.manage');
  await withTransaction(async (tx) => {
    const label = await lockFreezeTarget(tx, target, id);
    const info = await storeFreeze(tx, actor, target, id, reason);
    await audit(actor, {action: 'fund.freeze', targetType: `csr_${target}`, targetId: id, summary: `${label}: frozen. ${reason}`, after: info}, tx);
  });
}

export async function unfreezeFundRecord(actor: Actor, target: FundFreezeTarget, id: string): Promise<void> {
  assertPermission(actor.role, 'fund.manage');
  await withTransaction(async (tx) => {
    const label = await lockFreezeTarget(tx, target, id);
    const info = await clearFreeze(tx, target, id);
    await audit(actor, {action: 'fund.unfreeze', targetType: `csr_${target}`, targetId: id, summary: `${label}: unfrozen`, before: info}, tx);
  });
}
