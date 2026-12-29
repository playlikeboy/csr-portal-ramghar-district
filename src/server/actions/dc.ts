'use server';

import {eq} from 'drizzle-orm';
import {z} from 'zod';
import {runAction, UserFacingError, zOptText, zRequired, zUuid} from '../action';
import {requireActor} from '../authz';
import {getDb, schema} from '../db';
import {revalidateFundViews, revalidateProjectViews} from '../revalidate';
import {recordIndustryFinancials} from '../services/dc-dashboard';
import {getProjectById, transitionProject} from '../services/projects';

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
    revalidateFundViews();
  }, 'Industry CSR financial overview updated (net-profit basis).');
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
      throw new UserFacingError('Enter the approval order number.');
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
    const p = await getProjectById(d.projectId);
    revalidateProjectViews(d.projectId, p ? [p.slug] : []);
    return res;
  }, 'Decision recorded.');
}
