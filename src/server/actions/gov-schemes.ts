'use server';

import {revalidatePath, updateTag} from 'next/cache';
import {z} from 'zod';
import {SCHEME_CATEGORIES, SCHEME_LEVELS, isOfficialLink} from '@/lib/gov-schemes';
import {runAction, zRequired, zText} from '../action';
import {requireActor} from '../authz';
import {CSR_CACHE_TAGS} from '../cache';
import {deleteScheme, reorderScheme, saveScheme, setSchemePublished} from '../services/gov-schemes';

const SchemeId = z.string().trim().min(1).max(80);

const SchemeInput = z.object({
  id: SchemeId.nullable(),
  nameEn: zRequired('Scheme name', 140),
  nameHi: zText(140),
  level: z.enum(SCHEME_LEVELS),
  category: z.enum(SCHEME_CATEGORIES),
  benefitEn: zRequired('Benefit', 220),
  benefitHi: zText(220),
  whoEn: zRequired('Who can apply', 300),
  whoHi: zText(300),
  applyEn: zText(300),
  applyHi: zText(300),
  link: zText(300).refine((v) => v === '' || isOfficialLink(v), 'Use a full address that starts with https://'),
  isPublished: z.boolean(),
  updatedAt: zText(40),
});

function refreshSchemes() {
  updateTag(CSR_CACHE_TAGS.schemes);
  revalidatePath('/schemes');
  revalidatePath('/admin/schemes');
}

export async function saveSchemeAction(input: z.input<typeof SchemeInput>) {
  return runAction(SchemeInput, input, async (d) => {
    const actor = await requireActor('content.manage');
    const id = await saveScheme(actor, d);
    refreshSchemes();
    return {id};
  }, 'Scheme saved.');
}

export async function deleteSchemeAction(input: {id: string}) {
  return runAction(z.object({id: SchemeId}), input, async ({id}) => {
    const actor = await requireActor('content.manage');
    await deleteScheme(actor, id);
    refreshSchemes();
  }, 'Scheme deleted.');
}

export async function setSchemePublishedAction(input: {id: string; isPublished: boolean}) {
  return runAction(z.object({id: SchemeId, isPublished: z.boolean()}), input, async ({id, isPublished}) => {
    const actor = await requireActor('content.manage');
    await setSchemePublished(actor, id, isPublished);
    refreshSchemes();
  }, 'Scheme updated.');
}

export async function reorderSchemeAction(input: {id: string; step: -1 | 1}) {
  return runAction(z.object({id: SchemeId, step: z.union([z.literal(-1), z.literal(1)])}), input, async ({id, step}) => {
    const actor = await requireActor('content.manage');
    await reorderScheme(actor, id, step);
    refreshSchemes();
  }, 'Order updated.');
}
