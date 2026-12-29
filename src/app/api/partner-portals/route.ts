import {NextResponse} from 'next/server';
import {revalidatePath, revalidateTag} from 'next/cache';
import {z} from 'zod';
import {toActionError} from '@/server/action';
import {requireActor} from '@/server/authz';
import {CSR_CACHE_TAGS} from '@/server/cache';
import {savePartnerPortal} from '@/server/services/home-showcase';

const PartnerSchema = z.object({
  id: z.string().trim().max(80).optional().nullable(),
  name: z.string().trim().min(2, 'Add a partner name').max(180),
  subtitleEn: z.string().trim().min(1, 'Add an English subtitle').max(180),
  subtitleHi: z.string().trim().max(180).optional().nullable(),
  href: z.string().trim().min(1, 'Add a link').max(300),
  external: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(10),
  logoSrc: z.string().trim().max(300).optional().nullable(),
});

function revalidateShowcaseRoutes() {
  revalidateTag(CSR_CACHE_TAGS.homeShowcase, {expire: 0});
  revalidatePath('/');
  revalidatePath('/partners');
  revalidatePath('/admin/partner-portals');
}

function parseForm(form: FormData) {
  const rawFile = form.get('file');
  const file = rawFile instanceof File && rawFile.size > 0 ? rawFile : null;
  const payload = {
    id: form.get('id') || null,
    name: form.get('name'),
    subtitleEn: form.get('subtitleEn'),
    subtitleHi: form.get('subtitleHi') || null,
    href: form.get('href'),
    external: form.get('external') === 'true',
    isPublished: form.get('isPublished') !== 'false',
    sortOrder: form.get('sortOrder') || 10,
    logoSrc: form.get('logoSrc') || null,
  };
  return {file, payload};
}

export async function POST(req: Request) {
  try {
    const actor = await requireActor('content.manage');
    const {file, payload} = parseForm(await req.formData());
    const parsed = PartnerSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid partner payload.'}, {status: 400});
    }
    const row = await savePartnerPortal(actor, {...parsed.data, file});
    revalidateShowcaseRoutes();
    return NextResponse.json({ok: true, data: {id: row.id}});
  } catch (err) {
    const status = (err as {status?: number}).status ?? 500;
    return NextResponse.json(toActionError(err), {status: status >= 400 && status < 600 ? status : 500});
  }
}
