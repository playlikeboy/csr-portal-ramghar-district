'use server';

import {revalidatePath, updateTag} from 'next/cache';
import {z} from 'zod';
import {requireActor} from '../authz';
import {runAction, zOptMoney, zOptText, zRequired, zUuid} from '../action';
import {CSR_CACHE_TAGS} from '../cache';
import {expressInterest, toggleBookmark, withdrawInterest} from '../services/interests';

const ExpressSchema = z.object({
  projectId: zUuid,
  interestScope: zRequired('Describe what your organization wants to discuss', 2000).pipe(z.string().min(20, 'Add a little more detail (at least 20 characters)')),
  proposedSupport: zOptText(2000),
  indicativeAmount: zOptMoney,
  contactUserId: z.string().min(1, 'Choose an authorized contact'),
  acknowledgedNonCommitment: z.literal(true, {message: 'Please confirm the acknowledgement'}),
});

export async function expressInterestAction(input: unknown) {
  return runAction(
    ExpressSchema,
    input,
    async (d) => {
      const actor = await requireActor('interest.create');
      const res = await expressInterest(actor, d);
      updateTag(CSR_CACHE_TAGS.projects);
      revalidatePath('/corporate', 'layout');
      revalidatePath('/agency', 'layout');
      return res;
    },
    'Expression of interest recorded. The District CSR Cell will contact your authorized contact. This is not a CSR commitment.',
  );
}

export async function toggleBookmarkAction(input: unknown) {
  return runAction(z.object({projectId: zUuid}), input, async (d) => {
    const actor = await requireActor('interest.view_own');
    const res = await toggleBookmark(actor, d.projectId);
    revalidatePath('/corporate', 'layout');
    return res;
  });
}

export async function withdrawInterestAction(input: unknown) {
  return runAction(
    z.object({interestId: zUuid, reason: zRequired('Reason', 500)}),
    input,
    async (d) => {
      const actor = await requireActor('interest.view_own');
      await withdrawInterest(actor, d.interestId, d.reason);
      updateTag(CSR_CACHE_TAGS.projects);
      revalidatePath('/corporate/interests');
      return undefined;
    },
    'Interest withdrawn.',
  );
}
