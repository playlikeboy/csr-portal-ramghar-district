import {NextResponse} from 'next/server';
import {revalidatePath, revalidateTag} from 'next/cache';
import {z} from 'zod';
import {toActionError} from '@/server/action';
import {requireActor} from '@/server/authz';
import {CSR_CACHE_TAGS} from '@/server/cache';
import {NEWS_CATEGORIES} from '@/server/db/schema';
import {saveNewsItem} from '@/server/services/portal-content';

const BaseNewsSchema = z.object({
  title: z.string().trim().min(2, 'Add a headline').max(220),
  titleHi: z.string().trim().max(220).optional().nullable(),
  category: z.enum(NEWS_CATEGORIES).default('UPDATE'),
  summary: z.string().trim().min(2, 'Add a short summary').max(1500),
  summaryHi: z.string().trim().max(1500).optional().nullable(),
  body: z.string().trim().max(12000).optional().nullable(),
  bodyHi: z.string().trim().max(12000).optional().nullable(),
  publishedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a valid published date'),
  referenceCode: z.string().trim().max(80).optional().nullable(),
  linkUrl: z.string().trim().max(240).optional().nullable(),
  imageUrl: z.string().trim().max(300).optional().nullable(),
  attachmentUrl: z.string().trim().max(300).optional().nullable(),
  removePhoto: z.boolean().default(false),
  removeAttachment: z.boolean().default(false),
  isPinned: z.boolean().default(false),
  isPublished: z.boolean().default(true),
});

const PatchNewsSchema = BaseNewsSchema.extend({
  id: z.string().uuid('Invalid news item id'),
});

function parseNewsFormData(form: FormData) {
  const rawPhoto = form.get('photo');
  const photoFile = rawPhoto instanceof File && rawPhoto.size > 0 ? rawPhoto : null;
  const rawAttachment = form.get('attachment');
  const attachmentFile = rawAttachment instanceof File && rawAttachment.size > 0 ? rawAttachment : null;

  const payload = {
    id: form.get('id'),
    title: form.get('title'),
    titleHi: form.get('titleHi') || null,
    category: form.get('category') || 'UPDATE',
    summary: form.get('summary'),
    summaryHi: form.get('summaryHi') || null,
    body: form.get('body') || null,
    bodyHi: form.get('bodyHi') || null,
    publishedDate: form.get('publishedDate'),
    referenceCode: form.get('referenceCode') || null,
    linkUrl: form.get('linkUrl') || null,
    imageUrl: form.has('imageUrl') ? (form.get('imageUrl') || null) : undefined,
    attachmentUrl: form.has('attachmentUrl') ? (form.get('attachmentUrl') || null) : undefined,
    removePhoto: form.get('removePhoto') === 'true',
    removeAttachment: form.get('removeAttachment') === 'true',
    isPinned: form.get('isPinned') === 'true',
    isPublished: form.get('isPublished') !== 'false',
  };

  return {photoFile, attachmentFile, payload};
}

function revalidateNewsRoutes(id?: string) {
  revalidateTag(CSR_CACHE_TAGS.news, {expire: 0});
  revalidateTag(CSR_CACHE_TAGS.seo, {expire: 0});
  revalidatePath('/');
  revalidatePath('/news');
  revalidatePath('/success-stories');
  revalidatePath('/admin/news');
  if (id) revalidatePath(`/news/${id}`);
}

export async function POST(req: Request) {
  try {
    const actor = await requireActor('content.manage');
    const {photoFile, attachmentFile, payload} = parseNewsFormData(await req.formData());
    const parsed = BaseNewsSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid news payload.'}, {status: 400});
    }
    const id = await saveNewsItem(actor, {...parsed.data, photoFile, attachmentFile});
    revalidateNewsRoutes(id);
    return NextResponse.json({ok: true, data: {id}});
  } catch (err) {
    const status = (err as {status?: number}).status ?? 500;
    return NextResponse.json(toActionError(err), {status: status >= 400 && status < 600 ? status : 500});
  }
}

export async function PATCH(req: Request) {
  try {
    const actor = await requireActor('content.manage');
    const {photoFile, attachmentFile, payload} = parseNewsFormData(await req.formData());
    const parsed = PatchNewsSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid news update payload.'}, {status: 400});
    }
    const id = await saveNewsItem(actor, {...parsed.data, photoFile, attachmentFile});
    revalidateNewsRoutes(id);
    return NextResponse.json({ok: true, data: {id}});
  } catch (err) {
    const status = (err as {status?: number}).status ?? 500;
    return NextResponse.json(toActionError(err), {status: status >= 400 && status < 600 ? status : 500});
  }
}
