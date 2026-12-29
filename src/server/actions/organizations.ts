'use server';

import {revalidatePath, updateTag} from 'next/cache';
import {CSR_CACHE_TAGS} from '../cache';
import {z} from 'zod';
import {requireActor} from '../authz';
import {runAction, zOptText, zRequired, zUuid} from '../action';
import {OrganizationRecordSchema} from '../organization-input';
import {verifyOrganization} from '../services/org-admin';
import {deleteOrganization, saveOrganization} from '../services/org-records';
import {schema} from '../db';

/** Company and agency names appear on the public pages, in the lists and on every project. */
function refreshOrganization(id: string) {
  updateTag(CSR_CACHE_TAGS.partners);
  updateTag(CSR_CACHE_TAGS.projects);
  updateTag(CSR_CACHE_TAGS.stats);
  for (const base of ['/admin/corporates', '/admin/implementing-agencies']) {
    revalidatePath(base);
    revalidatePath(`${base}/${id}`);
  }
}

/** Adds a company or agency, or saves a correction to one (nodal officer). */
export async function saveOrganizationAction(input: z.input<typeof OrganizationRecordSchema>) {
  return runAction(
    OrganizationRecordSchema,
    input,
    async (d) => {
      const actor = await requireActor('org.manage');
      const {id} = await saveOrganization(actor, d);
      refreshOrganization(id);
      return {id};
    },
    input.id ? 'Changes saved.' : 'Added to the list.',
  );
}

const DeleteSchema = z.object({organizationId: zUuid, reason: zRequired('Reason', 500)});
export async function deleteOrganizationAction(input: z.input<typeof DeleteSchema>) {
  return runAction(
    DeleteSchema,
    input,
    async (d): Promise<undefined> => {
      const actor = await requireActor('org.manage');
      await deleteOrganization(actor, d.organizationId, d.reason);
      refreshOrganization(d.organizationId);
    },
    'Deleted.',
  );
}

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
      refreshOrganization(d.organizationId);
    },
    'Verification status recorded.',
  );
}
