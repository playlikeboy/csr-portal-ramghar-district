'use server';

import {z} from 'zod';
import {runAction, zOptText, zRequired, zUuid} from '../action';
import {requireActor} from '../authz';
import {revalidateFundViews} from '../revalidate';
import {recordBankTax} from '../services/bank-tax';
import {allocateFund, createFundAccount, reconcileFund, recordFundCredit, releaseFund} from '../services/funds';

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid YYYY-MM-DD date.');
const amount = z.coerce.number().finite().positive('Enter an amount greater than zero.');

const AccountInput = z.object({
  accountName: zRequired('Account name', 120),
  bankName: zRequired('Bank name', 120),
  branchName: z.string().trim().max(120).optional().nullable(),
  maskedAccountNumber: z.string().trim().max(40).optional().nullable(),
  openingBalance: z.coerce.number().finite().nonnegative('Opening balance cannot be negative.'),
  openingBalanceDate: date,
});

export async function createFundAccountAction(input: z.input<typeof AccountInput>) {
  return runAction(AccountInput, input, async (d) => {
    const actor = await requireActor('fund.manage');
    const row = await createFundAccount(actor, d);
    revalidateFundViews();
    return {id: row.id};
  }, 'District CSR bank ledger initialised.');
}

const CreditInput = z.object({
  accountId: zUuid,
  entryType: z.enum(['COMPANY_RECEIPT', 'INTEREST_CREDIT', 'LEGACY_RECEIPT', 'OTHER_RECEIPT']),
  amount,
  transactionDate: date,
  bankReference: z.string().trim().max(120).optional().nullable(),
  sourceName: z.string().trim().max(200).default(''),
  organizationId: z.string().uuid().optional().nullable().or(z.literal('').transform(() => null)),
  sourceDocumentId: z.string().uuid().optional().nullable().or(z.literal('').transform(() => null)),
  narration: zRequired('Narration / details', 1000),
});

export async function recordFundCreditAction(input: z.input<typeof CreditInput>) {
  return runAction(CreditInput, input, async (d) => {
    const actor = await requireActor('fund.manage');
    const row = await recordFundCredit(actor, {
      ...d,
      organizationId: d.organizationId || null,
      sourceDocumentId: d.sourceDocumentId || null,
    });
    revalidateFundViews();
    return {id: row.id};
  }, 'District CSR fund credit recorded.');
}

const BankTaxInput = z.object({
  accountId: zUuid,
  amount: amount.max(1e11),
  transactionDate: date,
  bankReference: zOptText(120),
  narration: zOptText(1000),
});

export async function recordBankTaxAction(input: z.input<typeof BankTaxInput>) {
  return runAction(BankTaxInput, input, async (d) => {
    const actor = await requireActor('fund.manage');
    const row = await recordBankTax(actor, d);
    revalidateFundViews();
    return {id: row.id};
  }, 'Bank tax deducted from the fund.');
}

const AllocationInput = z.object({
  accountId: zUuid,
  sourceEntryId: zUuid,
  projectId: zUuid,
  amount,
  allocationReference: zRequired('Sanction / allocation order number', 160),
  allocationDate: date,
  purpose: zRequired('Allocation purpose', 1000),
});

export async function allocateFundAction(input: z.input<typeof AllocationInput>) {
  return runAction(AllocationInput, input, async (d) => {
    const actor = await requireActor('fund.manage');
    const row = await allocateFund(actor, d);
    revalidateFundViews();
    return {id: row.id};
  }, 'Fund sanction / allocation recorded.');
}

const ReleaseInput = z.object({
  accountId: zUuid,
  allocationId: zUuid,
  amount,
  releaseDate: date,
  instalmentNumber: z.coerce.number().int().min(1),
  paymentReference: zRequired('UTR / payment reference', 120),
  remarks: z.string().trim().max(1000).optional().nullable(),
});

export async function releaseFundAction(input: z.input<typeof ReleaseInput>) {
  return runAction(ReleaseInput, input, async (d) => {
    const actor = await requireActor('fund.manage');
    const row = await releaseFund(actor, d);
    revalidateFundViews();
    return {id: row.id};
  }, 'Project instalment release recorded.');
}

const ReconcileInput = z.object({
  accountId: zUuid,
  statementDate: date,
  statementClosingBalance: z.coerce.number().finite().nonnegative(),
  statementReference: z.string().trim().max(160).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export async function reconcileFundAction(input: z.input<typeof ReconcileInput>) {
  return runAction(ReconcileInput, input, async (d) => {
    const actor = await requireActor('fund.manage');
    const row = await reconcileFund(actor, d);
    revalidateFundViews();
    return {id: row.id};
  }, 'Bank statement reconciliation recorded.');
}
