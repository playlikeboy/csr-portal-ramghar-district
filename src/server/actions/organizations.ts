'use server';

import {revalidatePath} from 'next/cache';
import {z} from 'zod';
import {requireActor} from '../authz';
import {runAction, zOptText, zUuid} from '../action';
import {verifyOrganization} from '../services/org-admin';
import {schema} from '../db';

const VerifySchema = z.object({
  organizationId: zUuid,
  status: z.enum(schema.verificationStatusEnum.enumValues),
  source: z.string().trim().max(500),
  notes: zOptText(2000),
});

/** Record a due-diligence / verification outcome for an organization (nodal officer). */
export async function verifyOrganizationAction(input: z.input<typeof VerifySchema>) {
  return runAction(
    VerifySchema,
    input,
    async (d) => {
      const actor = await requireActor('org.verify');
      await verifyOrganization(actor, d.organizationId, {status: d.status, source: d.source, notes: d.notes});
      revalidatePath('/admin/corporates');
      revalidatePath('/admin/implementing-agencies');
      revalidatePath(`/admin/corporates/${d.organizationId}`);
      revalidatePath(`/admin/implementing-agencies/${d.organizationId}`);
    },
    'Verification status recorded.',
  );
}
