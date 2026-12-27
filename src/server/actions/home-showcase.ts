'use server';

import {revalidatePath, updateTag} from 'next/cache';
import {z} from 'zod';
import {CSR_CACHE_TAGS} from '../cache';
import {runAction} from '../action';
import {requireActor} from '../authz';
import {deletePartnerPortal, reorderPartnerPortals} from '../services/home-showcase';

function revalidateShowcaseRoutes() {
  updateTag(CSR_CACHE_TAGS.homeShowcase);
  revalidatePath('/');
  revalidatePath('/partners');
  revalidatePath('/admin/partner-portals');
  revalidatePath('/admin/tokrie');
}

const PartnerId = z.string().trim().min(1).max(80);

export async function deletePartnerPortalAction(input: {id: string}) {
  return runAction(z.object({id: PartnerId}), input, async ({id}) => {
    const actor = await requireActor('content.manage');
    await deletePartnerPortal(actor, id);
    revalidateShowcaseRoutes();
  }, 'Partner portal removed.');
}

export async function reorderPartnerPortalsAction(input: {updates: Array<{id: string; sortOrder: number}>}) {
  return runAction(
    z.object({
      updates: z.array(z.object({id: PartnerId, sortOrder: z.coerce.number().int().min(0).max(9999)})).min(1).max(200),
    }),
    input,
    async (d) => {
      const actor = await requireActor('content.manage');
      await reorderPartnerPortals(actor, d.updates);
      revalidateShowcaseRoutes();
    },
    'Partner portal order updated.',
  );
}
