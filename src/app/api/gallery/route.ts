import {NextResponse} from 'next/server';
import {revalidatePath} from 'next/cache';
import {z} from 'zod';
import {toActionError} from '@/server/action';
import {requireActor} from '@/server/authz';
import {GALLERY_CATEGORIES} from '@/server/db/schema';
import {createGalleryPhoto} from '@/server/services/portal-content';

const UploadSchema = z.object({
  title: z.string().trim().min(2, 'Add a photo title').max(180),
  titleHi: z.string().trim().max(180).optional().nullable(),
  caption: z.string().trim().max(300).optional().nullable(),
  captionHi: z.string().trim().max(300).optional().nullable(),
  category: z.enum(GALLERY_CATEGORIES).default('DISTRICT'),
  blockName: z.string().trim().max(80).optional().nullable(),
  sourceCredit: z.string().trim().max(200).optional().nullable(),
  ctaHref: z.string().trim().max(200).optional().nullable(),
  showInHero: z.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(10),
  isPublished: z.boolean().default(true),
  imageUrl: z.string().trim().max(300).optional().nullable(),
});

export async function POST(req: Request) {
  try {
    const actor = await requireActor('content.manage');
    const form = await req.formData();
    const rawFile = form.get('file');
    const file = rawFile instanceof File && rawFile.size > 0 ? rawFile : null;

    const parsed = UploadSchema.safeParse({
      title: form.get('title'),
      titleHi: form.get('titleHi') || null,
      caption: form.get('caption') || null,
      captionHi: form.get('captionHi') || null,
      category: form.get('category') || 'DISTRICT',
      blockName: form.get('blockName') || null,
      sourceCredit: form.get('sourceCredit') || null,
      ctaHref: form.get('ctaHref') || null,
      showInHero: form.get('showInHero') === 'true',
      sortOrder: form.get('sortOrder') || 10,
      isPublished: form.get('isPublished') !== 'false',
      imageUrl: form.get('imageUrl') || null,
    });

    if (!parsed.success) {
      return NextResponse.json({ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid gallery payload.'}, {status: 400});
    }

    const row = await createGalleryPhoto(actor, {...parsed.data, file});
    revalidatePath('/');
    revalidatePath('/gallery');
    revalidatePath('/admin/gallery');
    return NextResponse.json({ok: true, data: {id: row.id}});
  } catch (err) {
    const status = (err as {status?: number}).status ?? 500;
    return NextResponse.json(toActionError(err), {status: status >= 400 && status < 600 ? status : 500});
  }
}
