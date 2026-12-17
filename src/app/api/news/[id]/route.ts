import {NextResponse} from 'next/server';
import {eq} from 'drizzle-orm';
import {getActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {can} from '@/server/rbac';
import {getObject} from '@/server/storage';

const INLINE_MIMES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);

/**
 * Serves admin-uploaded news cover photos and PDF/document attachments from R2/local storage.
 * Unpublished news items require `content.manage`.
 */
export async function GET(req: Request, {params}: {params: Promise<{id: string}>}) {
  const {id} = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse('Not found', {status: 404});

  const url = new URL(req.url);
  const kind = url.searchParams.get('kind') === 'photo' ? 'photo' : 'attachment';
  const forceDownload = url.searchParams.get('download') === '1';

  const [item] = await getDb().select().from(schema.newsItem).where(eq(schema.newsItem.id, id));
  if (!item) return new NextResponse('Not found', {status: 404});

  if (!item.isPublished) {
    const actor = await getActor();
    if (!actor || !can(actor.role, 'content.manage')) return new NextResponse('Not found', {status: 404});
  }

  const key = kind === 'photo' ? item.imageStorageKey : item.attachmentStorageKey;
  if (!key) return new NextResponse('Not found', {status: 404});

  const obj = await getObject(key);
  if (!obj) return new NextResponse('File not found in storage.', {status: 404});

  const contentType =
    kind === 'photo'
      ? item.imageMimeType || 'image/webp'
      : item.attachmentMimeType || 'application/octet-stream';

  const headers: Record<string, string> = {
    'Content-Type': contentType,
    'Cache-Control': item.isPublished ? 'public, max-age=3600, stale-while-revalidate=86400' : 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Content-Security-Policy': "default-src 'self'; frame-ancestors 'self'",
  };

  if (kind === 'attachment') {
    const safeName = (item.attachmentFileName || 'attachment').replace(/["\r\n]/g, '');
    const disposition = forceDownload || !INLINE_MIMES.has(contentType) ? 'attachment' : 'inline';
    headers['Content-Disposition'] = `${disposition}; filename="${safeName}"`;
  }

  return new NextResponse(obj.body, {headers});
}
