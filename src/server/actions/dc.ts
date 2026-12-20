'use server';

import {revalidatePath, updateTag} from 'next/cache';
import {CSR_CACHE_TAGS} from '../cache';
import {eq} from 'drizzle-orm';
import {z} from 'zod';
import {runAction, UserFacingError, zDate, zMoney, zOptText, zRequired, zUuid} from '../action';
import {requireActor} from '../authz';
import {getDb, schema} from '../db';
import {SECTORS} from '../db/schema';
import {createHistoricalProject, recordIndustryFinancials} from '../services/dc-dashboard';
import {transitionProject} from '../services/projects';

function revalidateDcRoutes() {
  updateTag(CSR_CACHE_TAGS.projects);
  updateTag(CSR_CACHE_TAGS.partners);
  updateTag(CSR_CACHE_TAGS.stats);
  updateTag(CSR_CACHE_TAGS.seo);
  revalidatePath('/dc');
  revalidatePath('/dc/funds');
  revalidatePath('/dc/monitoring');
  revalidatePath('/dc/register');
  revalidatePath('/dc/legacy');
  revalidatePath('/admin/dashboard');
  revalidatePath('/admin/projects');
  revalidatePath('/admin/corporates');
  revalidatePath('/projects');
}

const IndustryFinInput = z.object({
  organizationId: zUuid,
  financialDataYear: zRequired('Financial year', 16),
  annualTurnover: z
    .union([z.literal(''), z.null(), z.undefined(), z.coerce.number().min(0).max(1e14)])
    .transform((v) => (v === '' || v === null || v === undefined ? null : v)),
  averageNetProfit: z
    .union([z.literal(''), z.null(), z.undefined(), z.coerce.number().min(0).max(1e14)])
    .transform((v) => (v === '' || v === null || v === undefined ? null : v)),
  statutoryCsrObligation: z
    .union([z.literal(''), z.null(), z.undefined(), z.coerce.number().min(0).max(1e14)])
    .transform((v) => (v === '' || v === null || v === undefined ? null : v)),
  verified: z.boolean().default(true),
});

export async function recordIndustryFinancialsAction(input: z.input<typeof IndustryFinInput>) {
  return runAction(IndustryFinInput, input, async (d) => {
    const actor = await requireActor('org.verify');
    await recordIndustryFinancials(actor, d);
    revalidateDcRoutes();
  }, 'Industry CSR financial overview updated (net-profit basis).');
}

const HistoricalProjectInput = z.object({
  title: zRequired('Project title', 240),
  financialYear: zRequired('Financial year', 16),
  sector: z.enum(SECTORS),
  departmentId: zUuid,
  blockId: zUuid,
  panchayat: zOptText(120),
  village: zOptText(120),
  needStatement: zRequired('Scope / brief summary', 2000),
  sanctionLetterNo: zRequired('Sanction order / reference number', 120),
  sanctionLetterDate: zDate,
  sanctionedAmount: zMoney.refine((n) => n > 0, 'Sanctioned amount must be greater than zero'),
  releasedAmount: zMoney,
  expenditureVerified: zMoney,
  progressBucket: z.enum(['SANCTIONED_NOT_STARTED', 'IN_PROGRESS', 'DELAYED', 'COMPLETED']),
  physicalPercent: z.coerce.number().int().min(0).max(100),
  corporateId: z.string().uuid().optional().nullable().or(z.literal('').transform(() => null)),
  agencyId: z.string().uuid().optional().nullable().or(z.literal('').transform(() => null)),
  documentId: z.string().uuid().optional().nullable().or(z.literal('').transform(() => null)),
  coverImageUrl: zOptText(500).refine(
    (v) => v === null || v.startsWith('/') || v.startsWith('https://'),
    'Cover image URL must start with / or https://',
  ),
});

export async function createHistoricalProjectAction(input: z.input<typeof HistoricalProjectInput>) {
  return runAction(HistoricalProjectInput, input, async (d) => {
    const actor = await requireActor('legacy.manage');
    const row = await createHistoricalProject(actor, {
      ...d,
      corporateId: d.corporateId || null,
      agencyId: d.agencyId || null,
      documentId: d.documentId || null,
      coverImageUrl: d.coverImageUrl || null,
    });
    revalidateDcRoutes();
    return {id: row.id, referenceNumber: row.referenceNumber};
  }, 'Historical CSR project record and supporting documents saved.');
}

const DcDecisionInput = z.object({
  projectId: zUuid,
  decision: z.enum(['approve_for_listing', 'request_changes']),
  reference: zOptText(160),
  sanctionLetterDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable().or(z.literal('').transform(() => null)),
  reason: zRequired('Remarks / decision order summary', 2000),
});

export async function dcSanctionDecisionAction(input: z.input<typeof DcDecisionInput>) {
  return runAction(DcDecisionInput, input, async (d) => {
    const actor = await requireActor(d.decision === 'approve_for_listing' ? 'project.decide' : 'project.comment_internal');
    if (d.decision === 'approve_for_listing' && !d.reference?.trim()) {
      throw new UserFacingError('Enter the DC administrative sanction / order number.');
    }
    const res = await transitionProject(actor, d.projectId, d.decision, {
      reason: d.reason,
      reference: d.reference ?? undefined,
    });
    if (d.decision === 'approve_for_listing' && d.sanctionLetterDate) {
      await getDb()
        .update(schema.project)
        .set({sanctionLetterDate: d.sanctionLetterDate})
        .where(eq(schema.project.id, d.projectId));
    }
    revalidateDcRoutes();
    return res;
  }, 'DC sanction decision recorded.');
}
