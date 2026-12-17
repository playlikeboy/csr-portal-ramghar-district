'use server';

import {revalidatePath, updateTag} from 'next/cache';
import {CSR_CACHE_TAGS} from '../cache';
import {z} from 'zod';
import {requireActor} from '../authz';
import {runAction, zDate, zOptMoney, zOptText, zRequired, zUuid} from '../action';
import {submitFinancialReport, submitImpactObservation, submitProgress} from '../services/reporting';

const optUuid = z
  .union([z.literal(''), z.null(), z.undefined(), zUuid])
  .transform((v) => (v ? v : null));
const optPct = z
  .union([z.literal(''), z.null(), z.undefined(), z.coerce.number().int().min(0).max(100)])
  .transform((v) => (v === '' || v === null || v === undefined ? null : v));

const ProgressSchema = z.object({
  projectId: zUuid,
  milestoneId: optUuid,
  periodStart: zDate,
  periodEnd: zDate,
  narrative: zRequired('Progress narrative', 5000).pipe(z.string().min(30, 'Describe progress in at least 30 characters')),
  physicalProgressValue: zOptMoney,
  physicalProgressUnit: zOptText(60),
  milestoneProgressPercent: optPct,
  replacesId: optUuid,
});

export async function submitProgressAction(input: unknown) {
  return runAction(
    ProgressSchema,
    input,
    async (d) => {
      const actor = await requireActor('progress.submit');
      const row = await submitProgress(actor, d);
      updateTag(CSR_CACHE_TAGS.projects);
      updateTag(CSR_CACHE_TAGS.stats);
      revalidatePath('/agency', 'layout');
      return row;
    },
    'Progress report submitted for district review. Attach evidence below.',
  );
}

const ImpactSchema = z.object({
  indicatorId: zUuid,
  periodStart: zDate,
  periodEnd: zDate,
  actualValue: z.coerce.number().min(0, 'Value cannot be negative').max(1e12).transform(String),
  measurementMethod: zRequired('Measurement method', 500),
  evidenceSource: zOptText(500),
});

export async function submitImpactAction(input: unknown) {
  return runAction(
    ImpactSchema,
    input,
    async (d) => {
      const actor = await requireActor('impact.submit');
      const row = await submitImpactObservation(actor, d);
      updateTag(CSR_CACHE_TAGS.projects);
      updateTag(CSR_CACHE_TAGS.stats);
      revalidatePath('/agency/impact');
      return row;
    },
    'Impact observation submitted for review.',
  );
}

const FinancialSchema = z.object({
  projectId: zUuid,
  periodStart: zDate,
  periodEnd: zDate,
  csrCommitment: zOptMoney,
  fundsReleased: zOptMoney,
  expenditureReported: zOptMoney,
  otherSchemeFunding: zOptMoney,
  otherSchemeName: zOptText(200),
});

export async function submitFinancialAction(input: unknown) {
  return runAction(
    FinancialSchema,
    input,
    async (d) => {
      const actor = await requireActor('financial.submit');
      const row = await submitFinancialReport(actor, d);
      updateTag(CSR_CACHE_TAGS.projects);
      updateTag(CSR_CACHE_TAGS.stats);
      revalidatePath('/agency/financials');
      return row;
    },
    'Financial report submitted. Verified expenditure is recorded only after district review.',
  );
}
