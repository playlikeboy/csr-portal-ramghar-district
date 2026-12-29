import {NextResponse} from 'next/server';
import {revalidatePath, revalidateTag} from 'next/cache';
import {z} from 'zod';
import {toActionError} from '@/server/action';
import {requireActor} from '@/server/authz';
import {CSR_CACHE_TAGS} from '@/server/cache';
import {STORY_CATEGORIES} from '@/server/db/schema';
import {saveSuccessStory} from '@/server/services/portal-content';

const BaseStorySchema = z.object({
  title: z.string().trim().min(2, 'Add a story title').max(220),
  titleHi: z.string().trim().max(220).optional().nullable(),
  category: z.enum(STORY_CATEGORIES).default('PROJECT'),
  summary: z.string().trim().min(2, 'Add a short summary').max(1500),
  summaryHi: z.string().trim().max(1500).optional().nullable(),
  storyBody: z.string().trim().max(12000).optional().nullable(),
  storyBodyHi: z.string().trim().max(12000).optional().nullable(),
  blockName: z.string().trim().max(80).optional().nullable(),
  partnerName: z.string().trim().max(200).optional().nullable(),
  impactMetric: z.string().trim().max(200).optional().nullable(),
  impactMetricHi: z.string().trim().max(200).optional().nullable(),
  outcomeYear: z.string().trim().max(16).optional().nullable(),
  projectSlug: z.string().trim().max(180).optional().nullable(),
  imageUrl: z.string().trim().max(300).optional().nullable(),
  removeCover: z.boolean().default(false),
  extraPhotoUrls: z.array(z.string().trim().max(300)).default([]),
  removePhotoIds: z.array(z.string().trim().max(100)).default([]),
  showOnHome: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(10),
  isPublished: z.boolean().default(true),
});

const PatchStorySchema = BaseStorySchema.extend({
  id: z.string().uuid('Invalid success story id'),
});

function parseStoryFormData(form: FormData) {
  const rawCover = form.get('coverPhoto');
  const coverFile = rawCover instanceof File && rawCover.size > 0 ? rawCover : null;
  const extraPhotoFiles = form
    .getAll('extraPhotos')
    .filter((x): x is File => x instanceof File && x.size > 0);
  const extraPhotoUrlsRaw = String(form.get('extraPhotoUrls') ?? '');
  const extraPhotoUrls = extraPhotoUrlsRaw
    .split(/[\r\n,]+/)
    .map((u) => u.trim())
    .filter(Boolean);
  const removePhotoIdsRaw = String(form.get('removePhotoIds') ?? '');
  const removePhotoIds = removePhotoIdsRaw
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);

  const payload = {
    id: form.get('id'),
    title: form.get('title'),
    titleHi: form.get('titleHi') || null,
    category: form.get('category') || 'PROJECT',
    summary: form.get('summary'),
    summaryHi: form.get('summaryHi') || null,
    storyBody: form.get('storyBody') || null,
    storyBodyHi: form.get('storyBodyHi') || null,
    blockName: form.get('blockName') || null,
    partnerName: form.get('partnerName') || null,
    impactMetric: form.get('impactMetric') || null,
    impactMetricHi: form.get('impactMetricHi') || null,
    outcomeYear: form.get('outcomeYear') || null,
    projectSlug: form.get('projectSlug') || null,
    imageUrl: form.has('imageUrl') ? (form.get('imageUrl') || null) : undefined,
    removeCover: form.get('removeCover') === 'true',
    extraPhotoUrls,
    removePhotoIds,
    showOnHome: form.get('showOnHome') !== 'false',
    isFeatured: form.get('isFeatured') === 'true',
    sortOrder: form.get('sortOrder') || 10,
    isPublished: form.get('isPublished') !== 'false',
  };

  return {coverFile, extraPhotoFiles, payload};
}

function revalidateStoryRoutes() {
  revalidateTag(CSR_CACHE_TAGS.stories, {expire: 0});
  revalidateTag(CSR_CACHE_TAGS.seo, {expire: 0});
  revalidatePath('/');
  revalidatePath('/success-stories');
  revalidatePath('/admin/success-stories');
}

export async function POST(req: Request) {
  try {
    const actor = await requireActor('content.manage');
    const {coverFile, extraPhotoFiles, payload} = parseStoryFormData(await req.formData());
    const parsed = BaseStorySchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid story payload.'}, {status: 400});
    }
    const id = await saveSuccessStory(actor, {...parsed.data, coverFile, extraPhotoFiles});
    revalidateStoryRoutes();
    return NextResponse.json({ok: true, data: {id}});
  } catch (err) {
    const status = (err as {status?: number}).status ?? 500;
    return NextResponse.json(toActionError(err), {status: status >= 400 && status < 600 ? status : 500});
  }
}

export async function PATCH(req: Request) {
  try {
    const actor = await requireActor('content.manage');
    const {coverFile, extraPhotoFiles, payload} = parseStoryFormData(await req.formData());
    const parsed = PatchStorySchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid story update payload.'}, {status: 400});
    }
    const id = await saveSuccessStory(actor, {...parsed.data, coverFile, extraPhotoFiles});
    revalidateStoryRoutes();
    return NextResponse.json({ok: true, data: {id}});
  } catch (err) {
    const status = (err as {status?: number}).status ?? 500;
    return NextResponse.json(toActionError(err), {status: status >= 400 && status < 600 ? status : 500});
  }
}
