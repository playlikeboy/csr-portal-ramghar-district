import {NextResponse} from 'next/server';
import {toGeoDataset, toOpenDataset} from '@/lib/open-data';
import {absoluteUrl} from '@/lib/seo';
import {getPublicProjectRows, parsePublicFilters, searchPublicProjects} from '@/server/services/public';

export const dynamic = 'force-dynamic';

const CACHE = 'public, max-age=300, s-maxage=300, stale-while-revalidate=600';
const OPEN_HEADERS = {'Cache-Control': CACHE, 'Access-Control-Allow-Origin': '*', 'X-Content-Type-Options': 'nosniff'};

/**
 * GET /api/open-data/projects?format=json|geojson&<directory filters>
 * Read-only, no sign-in, usable from any website. Holds only projects and fields already on the public pages.
 */
export async function GET(req: Request): Promise<Response> {
  const params = new URL(req.url).searchParams;
  const format = params.get('format') ?? 'json';
  if (format !== 'json' && format !== 'geojson') {
    return NextResponse.json({error: 'Format must be json or geojson.'}, {status: 400, headers: {'Cache-Control': 'no-store'}});
  }
  try {
    const filters = Object.fromEntries([...params].filter(([key]) => key !== 'format'));
    const hasFilters = Object.keys(filters).length > 0;
    const rows = hasFilters ? (await searchPublicProjects({...parsePublicFilters(filters), view: 'map'})).allMatching : await getPublicProjectRows();
    if (format === 'json') return NextResponse.json(toOpenDataset(rows, absoluteUrl, new Date()), {headers: OPEN_HEADERS});
    return new Response(JSON.stringify(toGeoDataset(rows, absoluteUrl)), {headers: {...OPEN_HEADERS, 'Content-Type': 'application/geo+json; charset=utf-8'}});
  } catch (err) {
    console.error(JSON.stringify({event: 'open_data.failed', message: err instanceof Error ? err.message : String(err)}));
    return NextResponse.json({error: 'Open data is not available right now.'}, {status: 503, headers: {'Cache-Control': 'no-store'}});
  }
}
