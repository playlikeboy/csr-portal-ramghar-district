'use server';

import {revalidatePath, updateTag} from 'next/cache';
import {CSR_CACHE_TAGS} from '../cache';
import {z} from 'zod';
import {requireActor} from '../authz';
import {runAction, zDate, zOptDate, zOptText, zRequired, zUuid} from '../action';
import {createPartnership, updatePartnershipStatus} from '../services/partnerships';
import {schema} from '../db';

const CreateSchema = z.object({
  projectId: zUuid,
  interestId: z
    .string()
    .uuid()
    .optional()
    .nullable()
    .or(z.literal('').transform(() => null)),
  agreementReference: zRequired('Agreement reference', 200),
  effectiveDate: zDate,
  endDate: zOptDate,
  responsibilities: zOptText(4000),
  reportingSchedule: z.enum(['MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'ANNUAL']),
  status: z.enum(['DRAFT', 'ACTIVE']),
  funderOrganizationIds: z.array(zUuid).min(1, 'Add at least one CSR funding organization'),
  agencyOrganizationIds: z.array(zUuid).default([]),
  advanceProject: z.boolean().default(true),
});

/** Record a partnership agreement (documentation only — no funds move through the portal). */
export async function createPartnershipAction(input: z.input<typeof CreateSchema>) {
  return runAction(
    CreateSchema,
    input,
    async (d) => {
      const actor = await requireActor('partnership.manage');
      const res = await createPartnership(actor, {...d, interestId: d.interestId ?? null});
      updateTag(CSR_CACHE_TAGS.projects);
      updateTag(CSR_CACHE_TAGS.partners);
      updateTag(CSR_CACHE_TAGS.stats);
      revalidatePath('/admin/partnerships');
      revalidatePath('/admin/partner-interests');
      return res;
    },
    'Partnership recorded.',
  );
}

const StatusSchema = z.object({partnershipId: zUuid, status: z.enum(schema.partnershipStatusEnum.enumValues), reason: z.string().trim().max(1000).default('')});
export async function updatePartnershipStatusAction(input: z.input<typeof StatusSchema>) {
  return runAction(
    StatusSchema,
    input,
    async (d) => {
      const actor = await requireActor('partnership.manage');
      await updatePartnershipStatus(actor, d.partnershipId, d.status, d.reason);
      updateTag(CSR_CACHE_TAGS.projects);
      updateTag(CSR_CACHE_TAGS.partners);
      updateTag(CSR_CACHE_TAGS.stats);
      revalidatePath('/admin/partnerships');
      revalidatePath(`/admin/partnerships/${d.partnershipId}`);
    },
    'Partnership status updated.',
  );
}
