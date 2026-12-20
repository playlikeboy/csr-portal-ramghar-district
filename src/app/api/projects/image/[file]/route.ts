import {NextResponse} from 'next/server';
import {getObject} from '@/server/storage';

const MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

/** Streams uploaded optional project cover images stored under project-covers/. */
export async function GET(_req: Request, {params}: {params: Promise<{file: string}>}) {
  const {file} = await params;
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(file)) {
    return new NextResponse('Not found', {status: 404});
  }
  const obj = await getObject(`project-covers/${file}`);
  if (!obj) {
    return new NextResponse('Image not found', {status: 404});
  }
  const ext = file.split('.').pop()?.toLowerCase() ?? 'jpg';
  const contentType = obj.httpMetadata?.contentType || MIME_BY_EXT[ext] || 'image/jpeg';

  return new NextResponse(obj.body, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
