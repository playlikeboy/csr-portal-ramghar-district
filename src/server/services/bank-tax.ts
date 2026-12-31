import 'server-only';
import {formatINR} from '@/lib/format';
import {TAX_DEDUCTION} from '@/lib/fund-labels';
import {UserFacingError} from '../action';
import {audit} from '../audit';
import type {Actor} from '../authz';
import {schema, withTransaction, type Tx} from '../db';
import {assertPermission} from '../rbac';
import {balanceInTx, lockAccount} from './funds';

export interface BankTaxInput {
  accountId: string;
  amount: number;
  transactionDate: string;
  bankReference: string | null;
  narration: string | null;
}

/**
 * The bank takes its tax also when all the money is already sanctioned to projects. So the limit is the
 * bank balance, not the part of it that is still free.
 */
export async function assertBankHolds(tx: Tx, account: typeof schema.csrFundAccount.$inferSelect, more: number): Promise<void> {
  if (more <= 0) return;
  const balance = await balanceInTx(tx, account);
  if (more > balance) throw new UserFacingError(`The bank balance is only ${formatINR(Math.max(0, balance))}. Check the tax amount.`);
}

/** Records tax the bank took from the account, such as TDS on interest. It lowers the fund, the balance and what is left. */
export async function recordBankTax(actor: Actor, input: BankTaxInput) {
  assertPermission(actor.role, 'fund.manage');
  if (!(input.amount > 0) || !Number.isFinite(input.amount)) throw new UserFacingError('Amount must be greater than zero.');
  return withTransaction(async (tx) => {
    const account = await lockAccount(tx, input.accountId);
    if (input.transactionDate < account.openingBalanceDate) {
      throw new UserFacingError('The date cannot be earlier than the opening balance date of the account.');
    }
    await assertBankHolds(tx, account, input.amount);
    const values = {
      entryType: TAX_DEDUCTION,
      amount: String(input.amount),
      transactionDate: input.transactionDate,
      bankReference: input.bankReference,
      narration: input.narration || 'Tax deducted by the bank.',
    };
    const [entry] = await tx
      .insert(schema.csrFundEntry)
      .values({...values, accountId: account.id, direction: 'DEBIT', sourceName: 'Bank tax (TDS)', createdBy: actor.id})
      .returning();
    await audit(
      actor,
      {
        action: 'fund.tax.debit',
        targetType: 'csr_fund_entry',
        targetId: entry.id,
        summary: `${formatINR(input.amount)} bank tax deducted from the District CSR Fund.`,
        after: values,
      },
      tx,
    );
    return entry;
  });
}
