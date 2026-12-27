import {NextResponse} from 'next/server';
import {getActor} from '@/server/authz';
import {can} from '@/server/rbac';
import {getHomeAsset} from '@/server/services/home-showcase';

export async function GET(_req: Request, {params}: {params: Promise<{id: string}>}) {
  const {id} = await params;
  const decoded = decodeURIComponent(id);
  if (!/^[\w.-]{1,80}$/.test(decoded)) return new NextResponse('Not found', {status: 404});
  const asset = await getHomeAsset('partner', decoded);
  if (!asset) return new NextResponse('Not found', {status: 404});
  if (!asset.isPublished) {
    const actor = await getActor();
    if (!actor || !can(actor.role, 'content.manage')) return new NextResponse('Not found', {status: 404});
  }
  return new NextResponse(asset.body, {
    headers: {
      'Content-Type': asset.mimeType,
      'Cache-Control': asset.isPublished ? 'public, max-age=3600, stale-while-revalidate=86400' : 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
