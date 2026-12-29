import {NextResponse} from 'next/server';
import {revalidatePath, revalidateTag} from 'next/cache';
import {toActionError} from '@/server/action';
import {requireActor} from '@/server/authz';
import {CSR_CACHE_TAGS} from '@/server/cache';
import {saveTokrieShowcase} from '@/server/services/home-showcase';
import {parseTokrieShowcase} from '@/lib/home-showcase';

function revalidateShowcaseRoutes() {
  revalidateTag(CSR_CACHE_TAGS.homeShowcase, {expire: 0});
  revalidatePath('/');
  revalidatePath('/admin/tokrie');
}

export async function POST(req: Request) {
  try {
    const actor = await requireActor('content.manage');
    const form = await req.formData();
    const raw = form.get('payload');
    if (typeof raw !== 'string') {
      return NextResponse.json({ok: false, error: 'Missing showcase payload.'}, {status: 400});
    }
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(raw);
    } catch {
      return NextResponse.json({ok: false, error: 'Invalid showcase payload.'}, {status: 400});
    }
    const heroFile = form.get('heroFile');
    const logoFile = form.get('logoFile');
    const content = parseTokrieShowcase(parsedJson);
    const row = await saveTokrieShowcase(actor, {
      ...content,
      heroFile: heroFile instanceof File && heroFile.size > 0 ? heroFile : null,
      logoFile: logoFile instanceof File && logoFile.size > 0 ? logoFile : null,
    });
    revalidateShowcaseRoutes();
    return NextResponse.json({ok: true, data: {enabled: row.enabled}});
  } catch (err) {
    const status = (err as {status?: number}).status ?? 500;
    return NextResponse.json(toActionError(err), {status: status >= 400 && status < 600 ? status : 500});
  }
}
