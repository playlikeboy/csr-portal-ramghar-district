import {buildNewsFeed} from '@/lib/news-feed';
import {absoluteUrl} from '@/lib/seo';
import {getPublicNews} from '@/server/services/portal-content';

export const dynamic = 'force-dynamic';

/** RSS feed of published news. Add ?lang=hi for Hindi. */
export async function GET(req: Request): Promise<Response> {
  const locale = new URL(req.url).searchParams.get('lang') === 'hi' ? 'hi' : 'en';
  const feed = buildNewsFeed(await getPublicNews(), locale, absoluteUrl);
  return new Response(feed, {headers: {'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=300, s-maxage=900, stale-while-revalidate=3600'}});
}
