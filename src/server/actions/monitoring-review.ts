'use server';

import {revalidatePath, updateTag} from 'next/cache';
import {CSR_CACHE_TAGS} from '../cache';
import {z} from 'zod';
import {requireActor} from '../authz';
import {runAction, zRequired, zUuid} from '../action';
import {createImpactIndicator, reviewFinancialReport, reviewImpactObservation, reviewProgressUpdate} from '../services/monitoring-review';

const ProgressSchema = z.object({updateId: zUuid, decision: z.enum(['ACCEPTED', 'RETURNED', 'FLAGGED']), comment: z.string().trim().max(2000).default('')});
export async function reviewProgressAction(input: z.input<typeof ProgressSchema>) {
  return runAction(
    ProgressSchema,
    input,
    async (d) => {
      const actor = await requireActor('progress.review');
      await reviewProgressUpdate(actor, d.updateId, d.decision, d.comment);
      updateTag(CSR_CACHE_TAGS.projects);
      updateTag(CSR_CACHE_TAGS.stats);
      revalidatePath('/admin/monitoring');
    },
    'Review recorded.',
  );
}

const FinancialSchema = z.object({
  reportId: zUuid,
  decision: z.enum(['VERIFIED', 'RETURNED']),
  expenditureVerified: z.coerce.number().min(0).max(1e13).optional().nullable(),
  comment: z.string().trim().max(2000).default(''),
});
export async function reviewFinancialAction(input: z.input<typeof FinancialSchema>) {
  return runAction(
    FinancialSchema,
    input,
    async (d) => {
      const actor = await requireActor('financial.review');
      await reviewFinancialReport(actor, d.reportId, d);
      updateTag(CSR_CACHE_TAGS.projects);
      updateTag(CSR_CACHE_TAGS.stats);
      revalidatePath('/admin/financials');
    },
    'Financial review recorded.',
  );
}

const ObservationSchema = z.object({observationId: zUuid, decision: z.enum(['ACCEPTED', 'RETURNED', 'FLAGGED']), comment: z.string().trim().max(2000).default('')});
export async function reviewObservationAction(input: z.input<typeof ObservationSchema>) {
  return runAction(
    ObservationSchema,
    input,
    async (d) => {
      const actor = await requireActor('impact.manage');
      await reviewImpactObservation(actor, d.observationId, d.decision, d.comment);
      updateTag(CSR_CACHE_TAGS.projects);
      updateTag(CSR_CACHE_TAGS.stats);
      revalidatePath('/admin/impact');
    },
    'Observation review recorded.',
  );
}

const optNum = z.union([z.literal(''), z.null(), z.undefined(), z.coerce.number().min(0).max(1e12)]).transform((v) => (v === '' || v == null ? null : v));
const IndicatorSchema = z.object({
  projectId: zUuid,
  name: zRequired('Indicator name', 200),
  definition: zRequired('Definition', 2000),
  unit: zRequired('Unit', 40),
  baseline: optNum,
  target: optNum,
  methodology: zRequired('Methodology', 2000),
  frequency: z.enum(['MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'ANNUAL']),
  disaggregation: z.string().trim().max(500).optional().nullable(),
  source: z.string().trim().max(500).optional().nullable(),
});
export async function createIndicatorAction(input: z.input<typeof IndicatorSchema>) {
  return runAction(
    IndicatorSchema,
    input,
    async (d) => {
      const actor = await requireActor('impact.manage');
      const id = await createImpactIndicator(actor, d);
      updateTag(CSR_CACHE_TAGS.projects);
      updateTag(CSR_CACHE_TAGS.stats);
      revalidatePath('/admin/impact');
      return id;
    },
    'Indicator defined.',
  );
}
