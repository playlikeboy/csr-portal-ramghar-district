import {NextResponse} from 'next/server';
import {eq} from 'drizzle-orm';
import {getActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {can} from '@/server/rbac';
import {getObject} from '@/server/storage';

/** Serves admin-uploaded gallery images from R2/local storage. Unpublished items require content.manage. */
export async function GET(_req: Request, {params}: {params: Promise<{id: string}>}) {
  const {id} = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse('Not found', {status: 404});
  const [item] = await getDb().select().from(schema.galleryItem).where(eq(schema.galleryItem.id, id));
  if (!item || !item.storageKey) return new NextResponse('Not found', {status: 404});
  if (!item.isPublished) {
    const actor = await getActor();
    if (!actor || !can(actor.role, 'content.manage')) return new NextResponse('Not found', {status: 404});
  }
  const obj = await getObject(item.storageKey);
  if (!obj) return new NextResponse('Image not found in storage.', {status: 404});

  return new NextResponse(obj.body, {
    headers: {
      'Content-Type': item.mimeType || 'image/webp',
      'Cache-Control': item.isPublished ? 'public, max-age=3600, stale-while-revalidate=86400' : 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
