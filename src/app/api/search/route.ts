import {NextResponse} from 'next/server';
import type {SearchData} from '@/lib/site-search';
import {getPublicNews} from '@/server/services/portal-content';
import {getPublicProjectRows} from '@/server/services/public';

export const dynamic = 'force-dynamic';

/** Titles and places of public records for the quick search. Both reads are already limited to public rows and cached. */
export async function GET(): Promise<NextResponse> {
  try {
    const [projects, news] = await Promise.all([getPublicProjectRows(), getPublicNews()]);
    const data: SearchData = {
      projects: projects.map((p) => ({
        slug: p.slug,
        title: p.title,
        reference: p.referenceNumber,
        block: p.blockName,
        sector: p.sector,
        place: [p.village, p.panchayat].filter(Boolean).join(' '),
      })),
      news: news.map((n) => ({id: n.id, title: n.title, titleHi: n.titleHi ?? null})),
    };
    return NextResponse.json(data, {headers: {'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=600'}});
  } catch (err) {
    console.error(JSON.stringify({event: 'search.index_failed', message: err instanceof Error ? err.message : String(err)}));
    return NextResponse.json({error: 'Search is not available right now.'}, {status: 503, headers: {'Cache-Control': 'no-store'}});
  }
}
