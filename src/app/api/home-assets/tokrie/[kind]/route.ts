import {NextResponse} from 'next/server';
import {getHomeAsset} from '@/server/services/home-showcase';

export async function GET(_req: Request, {params}: {params: Promise<{kind: string}>}) {
  const {kind} = await params;
  if (kind !== 'hero' && kind !== 'logo') return new NextResponse('Not found', {status: 404});
  const asset = await getHomeAsset(kind === 'hero' ? 'tokrie-hero' : 'tokrie-logo');
  if (!asset) return new NextResponse('Not found', {status: 404});
  return new NextResponse(asset.body, {
    headers: {
      'Content-Type': asset.mimeType,
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
