'use server';

import {revalidatePath, updateTag} from 'next/cache';
import {z} from 'zod';
import {runAction, zDate, zMoney, zOptText, zRequired, zUuid} from '../action';
import {requireActor} from '../authz';
import {CSR_CACHE_TAGS} from '../cache';
import {PAYMENT_MODES} from '../db/schema';
import {
  reviewPartnerFundSubmission,
  submitPartnerFund,
  updatePartnerFund,
  withdrawPartnerFund,
} from '../services/partner-funds';

const optUuid = z
  .union([z.literal(''), z.null(), z.undefined(), zUuid])
  .transform((v) => (v ? v : null));

const PartnerFundBaseSchema = z.object({
  amount: zMoney.refine((v) => v > 0, 'Transfer amount must be greater than zero'),
  transactionDate: zDate,
  financialYear: zOptText(16),
  paymentMode: z.enum(PAYMENT_MODES).default('RTGS_NEFT'),
  bankReference: zRequired('UTR / transaction / cheque reference', 120),
  remitterBank: zOptText(120),
  projectId: optUuid,
  sourceDocumentId: optUuid,
  narration: zRequired('Transfer remarks / purpose', 1000),
});

const UpdatePartnerFundSchema = PartnerFundBaseSchema.extend({
  submissionId: zUuid,
});

const WithdrawPartnerFundSchema = z.object({
  submissionId: zUuid,
});

const ReviewPartnerFundSchema = z.object({
  submissionId: zUuid,
  decision: z.enum(['APPROVE', 'RETURN']),
  amount: z
    .union([z.literal(''), z.null(), z.undefined(), z.coerce.number().finite().positive()])
    .transform((v) => (v === '' || v === null || v === undefined ? null : Number(v))),
  transactionDate: z
    .union([z.literal(''), z.null(), z.undefined(), zDate])
    .transform((v) => (v ? v : null)),
  bankReference: zOptText(120),
  comment: zOptText(1000),
});

function revalidateFundFlowRoutes() {
  updateTag(CSR_CACHE_TAGS.projects);
  updateTag(CSR_CACHE_TAGS.partners);
  updateTag(CSR_CACHE_TAGS.stats);
  updateTag(CSR_CACHE_TAGS.seo);
  revalidatePath('/');
  revalidatePath('/partners');
  revalidatePath('/corporate');
  revalidatePath('/corporate/dashboard');
  revalidatePath('/corporate/funds');
  revalidatePath('/dc');
  revalidatePath('/dc/funds');
  revalidatePath('/dc/register');
  revalidatePath('/admin/dashboard');
  revalidatePath('/admin/corporates');
  revalidatePath('/admin/audit-logs');
}

export async function submitPartnerFundAction(input: z.input<typeof PartnerFundBaseSchema>) {
  return runAction(
    PartnerFundBaseSchema,
    input,
    async (d) => {
      const actor = await requireActor('fund.submit');
      const row = await submitPartnerFund(actor, {
        ...d,
        amount: Number(d.amount),
      });
      revalidateFundFlowRoutes();
      return {id: row.id};
    },
    'CSR fund transfer submitted for Nodal Officer approval.',
  );
}

export async function updatePartnerFundAction(input: z.input<typeof UpdatePartnerFundSchema>) {
  return runAction(
    UpdatePartnerFundSchema,
    input,
    async (d) => {
      const actor = await requireActor('fund.submit');
      const row = await updatePartnerFund(actor, {
        ...d,
        amount: Number(d.amount),
      });
      revalidateFundFlowRoutes();
      return {id: row.id};
    },
    'CSR fund transfer updated and resubmitted for approval.',
  );
}

export async function withdrawPartnerFundAction(input: z.input<typeof WithdrawPartnerFundSchema>) {
  return runAction(
    WithdrawPartnerFundSchema,
    input,
    async (d) => {
      const actor = await requireActor('fund.submit');
      const row = await withdrawPartnerFund(actor, d.submissionId);
      revalidateFundFlowRoutes();
      return {id: row.id};
    },
    'Fund submission withdrawn.',
  );
}

export async function reviewPartnerFundAction(input: z.input<typeof ReviewPartnerFundSchema>) {
  return runAction(
    ReviewPartnerFundSchema,
    input,
    async (d) => {
      const actor = await requireActor('fund.manage');
      const row = await reviewPartnerFundSubmission(actor, d);
      revalidateFundFlowRoutes();
      return {id: row.id, status: row.status};
    },
    input.decision === 'APPROVE'
      ? 'Partner fund verified and credited to District CSR Passbook.'
      : 'Fund submission returned to CSR partner for clarification.',
  );
}
