'use server';

import {revalidatePath, updateTag} from 'next/cache';
import {CSR_CACHE_TAGS} from '../cache';
import {z} from 'zod';
import {runAction, zDate, zOptText, zRequired, zUuid} from '../action';
import {requireActor} from '../authz';
import {GALLERY_CATEGORIES, NEWS_CATEGORIES} from '../db/schema';
import {
  deleteAwardEntry,
  deleteGalleryPhoto,
  deleteNewsItem,
  deleteSuccessStory,
  reorderGalleryPhotos,
  saveAwardEntry,
  saveNewsItem,
  setHomeSuccessStoriesEnabled,
  updateGalleryPhoto,
} from '../services/portal-content';

function revalidateContentRoutes() {
  updateTag(CSR_CACHE_TAGS.gallery);
  updateTag(CSR_CACHE_TAGS.awards);
  updateTag(CSR_CACHE_TAGS.news);
  updateTag(CSR_CACHE_TAGS.stories);
  updateTag(CSR_CACHE_TAGS.seo);
  revalidatePath('/');
  revalidatePath('/gallery');
  revalidatePath('/awards');
  revalidatePath('/news');
  revalidatePath('/success-stories');
  revalidatePath('/sitemap');
  revalidatePath('/admin/gallery');
  revalidatePath('/admin/awards');
  revalidatePath('/admin/news');
  revalidatePath('/admin/success-stories');
}

const GalleryUpdateInput = z.object({
  id: zUuid,
  title: zRequired('Title', 180),
  titleHi: zOptText(180),
  caption: zOptText(300),
  captionHi: zOptText(300),
  category: z.enum(GALLERY_CATEGORIES),
  blockName: zOptText(80),
  sourceCredit: zOptText(200),
  ctaHref: zOptText(200),
  showInHero: z.boolean(),
  sortOrder: z.coerce.number().int().min(0).max(9999),
  isPublished: z.boolean(),
  imageUrl: zOptText(300),
});

export async function updateGalleryPhotoAction(input: z.input<typeof GalleryUpdateInput>) {
  return runAction(GalleryUpdateInput, input, async (d) => {
    const actor = await requireActor('content.manage');
    await updateGalleryPhoto(actor, d);
    revalidateContentRoutes();
  }, 'Gallery photo updated.');
}

const ReorderGalleryInput = z.object({
  updates: z.array(z.object({id: zUuid, sortOrder: z.coerce.number().int().min(0).max(9999)})).min(1).max(100),
});

export async function reorderGalleryPhotosAction(input: z.input<typeof ReorderGalleryInput>) {
  return runAction(ReorderGalleryInput, input, async (d) => {
    const actor = await requireActor('content.manage');
    await reorderGalleryPhotos(actor, d.updates);
    revalidateContentRoutes();
  }, 'Gallery slide order updated.');
}

export async function deleteGalleryPhotoAction(input: {id: string}) {
  return runAction(z.object({id: zUuid}), input, async ({id}) => {
    const actor = await requireActor('content.manage');
    await deleteGalleryPhoto(actor, id);
    revalidateContentRoutes();
  }, 'Gallery photo removed.');
}

const AwardInput = z.object({
  id: z.string().uuid().optional().nullable(),
  title: zRequired('Award title', 200),
  titleHi: zOptText(200),
  awardYear: zRequired('Award year', 16),
  category: zRequired('Category', 80),
  recipientName: zRequired('Recipient organization / block', 200),
  projectTitle: zOptText(240),
  blockName: zOptText(80),
  summary: zRequired('Summary', 1000),
  summaryHi: zOptText(1000),
  citationRef: zOptText(120),
  isPublished: z.boolean().default(true),
});

export async function saveAwardEntryAction(input: z.input<typeof AwardInput>) {
  return runAction(AwardInput, input, async (d) => {
    const actor = await requireActor('content.manage');
    const id = await saveAwardEntry(actor, d);
    revalidateContentRoutes();
    return {id};
  }, 'Award saved.');
}

export async function deleteAwardEntryAction(input: {id: string}) {
  return runAction(z.object({id: zUuid}), input, async ({id}) => {
    const actor = await requireActor('content.manage');
    await deleteAwardEntry(actor, id);
    revalidateContentRoutes();
  }, 'Award removed.');
}

const NewsInput = z.object({
  id: z.string().uuid().optional().nullable(),
  title: zRequired('Headline', 220),
  titleHi: zOptText(220),
  category: z.enum(NEWS_CATEGORIES),
  summary: zRequired('Summary', 1500),
  summaryHi: zOptText(1500),
  body: zOptText(12000),
  bodyHi: zOptText(12000),
  publishedDate: zDate,
  referenceCode: zOptText(80),
  linkUrl: zOptText(240),
  imageUrl: zOptText(300),
  attachmentUrl: zOptText(300),
  removePhoto: z.boolean().optional(),
  removeAttachment: z.boolean().optional(),
  isPinned: z.boolean().default(false),
  isPublished: z.boolean().default(true),
});

export async function saveNewsItemAction(input: z.input<typeof NewsInput>) {
  return runAction(NewsInput, input, async (d) => {
    const actor = await requireActor('content.manage');
    const id = await saveNewsItem(actor, d);
    revalidateContentRoutes();
    return {id};
  }, 'News update saved.');
}

export async function deleteNewsItemAction(input: {id: string}) {
  return runAction(z.object({id: zUuid}), input, async ({id}) => {
    const actor = await requireActor('content.manage');
    await deleteNewsItem(actor, id);
    revalidateContentRoutes();
  }, 'News update removed.');
}

export async function deleteSuccessStoryAction(input: {id: string}) {
  return runAction(z.object({id: zUuid}), input, async ({id}) => {
    const actor = await requireActor('content.manage');
    await deleteSuccessStory(actor, id);
    revalidateContentRoutes();
  }, 'Success story removed.');
}

export async function toggleHomeSuccessStoriesSectionAction(input: {enabled: boolean}) {
  return runAction(z.object({enabled: z.boolean()}), input, async ({enabled}) => {
    const actor = await requireActor('content.manage');
    await setHomeSuccessStoriesEnabled(actor, enabled);
    revalidateContentRoutes();
  }, 'Landing page Success Stories visibility updated.');
}
