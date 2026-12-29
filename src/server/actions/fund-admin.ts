'use server';

import {z} from 'zod';
import {runAction, zDate, zOptText, zRequired, zUuid, type ActionResult} from '../action';
import {requireActor} from '../authz';
import {revalidateFundViews} from '../revalidate';
import {deleteFundAccount, deleteFundAllocation, deleteFundEntry, freezeFundRecord, unfreezeFundRecord, updateFundAccount, updateFundEntry} from '../services/fund-admin';

const reason = zRequired('Reason', 500);

const EntryInput = z.object({
  entryId: zUuid,
  amount: z.coerce.number({message: 'Enter the amount'}).finite().positive('Enter an amount greater than zero').max(1e11),
  transactionDate: zDate,
  bankReference: zOptText(120),
  sourceName: z.string().trim().max(200).default(''),
  organizationId: z
    .string()
    .uuid()
    .optional()
    .nullable()
    .or(z.literal('').transform(() => null))
    .transform((v) => v ?? null),
  narration: zRequired('Details', 1000),
});
export type FundEntryInput = z.input<typeof EntryInput>;

export async function updateFundEntryAction(input: FundEntryInput): Promise<ActionResult<undefined>> {
  return runAction(EntryInput, input, async (d) => {
    const actor = await requireActor('fund.manage');
    await updateFundEntry(actor, d);
    revalidateFundViews();
    return undefined;
  }, 'Fund entry saved.');
}

const WithReason = z.object({id: zUuid, reason});
export type FundReasonInput = z.input<typeof WithReason>;

export async function deleteFundEntryAction(input: FundReasonInput): Promise<ActionResult<undefined>> {
  return runAction(WithReason, input, async (d) => {
    const actor = await requireActor('fund.manage');
    await deleteFundEntry(actor, {entryId: d.id, reason: d.reason});
    revalidateFundViews();
    return undefined;
  }, 'Fund entry deleted.');
}

export async function deleteFundAllocationAction(input: FundReasonInput): Promise<ActionResult<undefined>> {
  return runAction(WithReason, input, async (d) => {
    const actor = await requireActor('fund.manage');
    await deleteFundAllocation(actor, {allocationId: d.id, reason: d.reason});
    revalidateFundViews();
    return undefined;
  }, 'Sanction deleted.');
}

const AccountInput = z.object({
  accountId: zUuid,
  accountName: zRequired('Account name', 120),
  bankName: zRequired('Bank name', 120),
  branchName: zOptText(120),
  maskedAccountNumber: zOptText(40),
  openingBalance: z.coerce.number({message: 'Enter the opening balance'}).finite().nonnegative('Opening balance cannot be negative').max(1e11),
  openingBalanceDate: zDate,
});
export type FundAccountInput = z.input<typeof AccountInput>;

export async function updateFundAccountAction(input: FundAccountInput): Promise<ActionResult<undefined>> {
  return runAction(AccountInput, input, async (d) => {
    const actor = await requireActor('fund.manage');
    await updateFundAccount(actor, d);
    revalidateFundViews();
    return undefined;
  }, 'Bank account saved.');
}

export async function deleteFundAccountAction(input: FundReasonInput): Promise<ActionResult<undefined>> {
  return runAction(WithReason, input, async (d) => {
    const actor = await requireActor('fund.manage');
    await deleteFundAccount(actor, {accountId: d.id, reason: d.reason});
    revalidateFundViews();
    return undefined;
  }, 'Bank account deleted.');
}

const target = z.enum(['fund_entry', 'fund_account']);
const FreezeInput = z.object({target, id: zUuid, reason});
const UnfreezeInput = z.object({target, id: zUuid});

export async function freezeFundRecordAction(input: z.input<typeof FreezeInput>): Promise<ActionResult<undefined>> {
  return runAction(FreezeInput, input, async (d) => {
    const actor = await requireActor('fund.manage');
    await freezeFundRecord(actor, d.target, d.id, d.reason);
    revalidateFundViews();
    return undefined;
  }, 'Frozen. This record is now read-only.');
}

export async function unfreezeFundRecordAction(input: z.input<typeof UnfreezeInput>): Promise<ActionResult<undefined>> {
  return runAction(UnfreezeInput, input, async (d) => {
    const actor = await requireActor('fund.manage');
    await unfreezeFundRecord(actor, d.target, d.id);
    revalidateFundViews();
    return undefined;
  }, 'Unfrozen. This record can be edited again.');
}
