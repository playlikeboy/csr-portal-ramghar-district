import {NextResponse} from 'next/server';
import {eq} from 'drizzle-orm';
import {getActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {can} from '@/server/rbac';
import {getObject} from '@/server/storage';

/** Serves admin-uploaded success story cover & extra photos from R2/local storage. */
export async function GET(req: Request, {params}: {params: Promise<{id: string}>}) {
  const {id} = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse('Not found', {status: 404});

  const url = new URL(req.url);
  const kind = url.searchParams.get('kind') === 'photo' ? 'photo' : 'cover';
  const photoId = url.searchParams.get('photoId');

  const [item] = await getDb().select().from(schema.successStory).where(eq(schema.successStory.id, id));
  if (!item) return new NextResponse('Not found', {status: 404});

  if (!item.isPublished) {
    const actor = await getActor();
    if (!actor || !can(actor.role, 'content.manage')) return new NextResponse('Not found', {status: 404});
  }

  let key: string | null = null;
  let mimeType = 'image/webp';

  if (kind === 'cover') {
    key = item.imageStorageKey;
    mimeType = item.imageMimeType || 'image/webp';
  } else if (photoId) {
    const match = (Array.isArray(item.photos) ? item.photos : []).find((p) => p.id === photoId);
    if (match?.storageKey) {
      key = match.storageKey;
      mimeType = match.mimeType || 'image/webp';
    }
  }

  if (!key) return new NextResponse('Not found', {status: 404});
  const obj = await getObject(key);
  if (!obj) return new NextResponse('Image not found in storage.', {status: 404});

  return new NextResponse(obj.body, {
    headers: {
      'Content-Type': mimeType,
      'Cache-Control': item.isPublished ? 'public, max-age=3600, stale-while-revalidate=86400' : 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
