'use server';

import {revalidatePath, updateTag} from 'next/cache';
import {CSR_CACHE_TAGS} from '../cache';
import {z} from 'zod';
import {requireActor} from '../authz';
import {runAction, zDate, zOptText, zRequired, zUuid} from '../action';
import {addMeasuredValue, deleteIndicator, deleteMeasuredValue, editIndicator} from '../services/impact-records';
import {addProgressUpdate, deleteProgressUpdate} from '../services/progress-records';
import {createImpactIndicator, reviewFinancialReport, reviewImpactObservation, reviewProgressUpdate} from '../services/monitoring-review';

const ProgressSchema = z.object({updateId: zUuid, decision: z.enum(['ACCEPTED', 'RETURNED', 'FLAGGED']), comment: z.string().trim().max(2000).default('')});
export async function reviewProgressAction(input: z.input<typeof ProgressSchema>) {
  return runAction(
    ProgressSchema,
    input,
    async (d) => {
      const actor = await requireActor('progress.review');
      await reviewProgressUpdate(actor, d.updateId, d.decision, d.comment);
      refreshProgress();
    },
    'Review recorded.',
  );
}

function refreshProgress() {
  updateTag(CSR_CACHE_TAGS.projects);
  updateTag(CSR_CACHE_TAGS.stats);
  revalidatePath('/admin/monitoring');
}

const OfficeProgressSchema = z.object({
  projectId: z.uuid('Choose a project'),
  milestoneId: z.uuid().nullable(),
  periodStart: zDate,
  periodEnd: zDate,
  narrative: zRequired('What was done', 5000),
  milestoneProgressPercent: z.union([z.literal('').transform(() => null), z.null(), z.coerce.number('Enter a number').int('Enter a whole number').min(0).max(100, 'Enter 100 or less')]),
});
export async function addProgressUpdateAction(input: z.input<typeof OfficeProgressSchema>) {
  return runAction(
    OfficeProgressSchema,
    input,
    async (d): Promise<undefined> => {
      const actor = await requireActor('project.edit_any');
      await addProgressUpdate(actor, d);
      refreshProgress();
    },
    'Update added.',
  );
}

const DeleteSchema = z.object({id: zUuid, reason: zRequired('Reason', 500)});
export async function deleteProgressUpdateAction(input: z.input<typeof DeleteSchema>) {
  return runAction(
    DeleteSchema,
    input,
    async (d): Promise<undefined> => {
      const actor = await requireActor('project.edit_any');
      await deleteProgressUpdate(actor, d.id, d.reason);
      refreshProgress();
    },
    'Update deleted.',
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
      refreshImpact();
    },
    'Observation review recorded.',
  );
}

const optNum = z.union([z.literal(''), z.null(), z.undefined(), z.coerce.number().min(0).max(1e12)]).transform((v) => (v === '' || v == null ? null : v));
const indicatorTerms = {
  name: zRequired('Indicator name', 200),
  definition: zRequired('Definition', 2000),
  unit: zRequired('Unit', 40),
  baseline: optNum,
  target: optNum,
  methodology: zRequired('Methodology', 2000),
  frequency: z.enum(['MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'ANNUAL']),
  disaggregation: zOptText(500),
  source: zOptText(500),
};

function refreshImpact() {
  updateTag(CSR_CACHE_TAGS.projects);
  updateTag(CSR_CACHE_TAGS.stats);
  revalidatePath('/admin/impact');
}

const IndicatorSchema = z.object({projectId: zUuid, ...indicatorTerms});
export async function createIndicatorAction(input: z.input<typeof IndicatorSchema>) {
  return runAction(
    IndicatorSchema,
    input,
    async (d) => {
      const actor = await requireActor('impact.manage');
      const id = await createImpactIndicator(actor, d);
      refreshImpact();
      return id;
    },
    'Indicator defined.',
  );
}

const EditIndicatorSchema = z.object({indicatorId: zUuid, loadedAt: z.string().max(40), ...indicatorTerms});
export async function editIndicatorAction(input: z.input<typeof EditIndicatorSchema>) {
  return runAction(
    EditIndicatorSchema,
    input,
    async ({indicatorId, loadedAt, ...terms}): Promise<undefined> => {
      const actor = await requireActor('impact.manage');
      await editIndicator(actor, indicatorId, loadedAt, terms);
      refreshImpact();
    },
    'Changes saved.',
  );
}

export async function deleteIndicatorAction(input: z.input<typeof DeleteSchema>) {
  return runAction(
    DeleteSchema,
    input,
    async (d): Promise<undefined> => {
      const actor = await requireActor('impact.manage');
      await deleteIndicator(actor, d.id, d.reason);
      refreshImpact();
    },
    'Indicator deleted.',
  );
}

const ValueSchema = z.object({
  indicatorId: zUuid,
  periodStart: zDate,
  periodEnd: zDate,
  actualValue: z.coerce.number('Enter a number').min(0, 'Enter zero or more').max(1e11),
  measurementMethod: zOptText(1000),
  evidenceSource: zOptText(500),
});
export async function addMeasuredValueAction(input: z.input<typeof ValueSchema>) {
  return runAction(
    ValueSchema,
    input,
    async (d): Promise<undefined> => {
      const actor = await requireActor('impact.manage');
      await addMeasuredValue(actor, d);
      refreshImpact();
    },
    'Value added.',
  );
}

export async function deleteMeasuredValueAction(input: z.input<typeof DeleteSchema>) {
  return runAction(
    DeleteSchema,
    input,
    async (d): Promise<undefined> => {
      const actor = await requireActor('impact.manage');
      await deleteMeasuredValue(actor, d.id, d.reason);
      refreshImpact();
    },
    'Value deleted.',
  );
}
