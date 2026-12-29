import {NextResponse, type NextRequest} from 'next/server';
import {REQUEST_PATH_HEADER} from '@/lib/request-path';
import {LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, LOCALE_OVERRIDE_HEADER, isLocale} from '@/lib/i18n/config';

/**
 * `?lang=hi` / `?lang=en` language links (used by hreflang and shareable Hindi URLs).
 * The query value is passed to the server render as a request header (layouts cannot read search params)
 * and saved in the `lang` cookie, so later pages and client navigations stay in the same language.
 *
 * Workspace pages also get their own address as a request header: server code cannot read it otherwise,
 * and the sign-in redirect needs it to return to the same page.
 * Runs only on requests with a `lang` query and on workspace pages (see `config.matcher`).
 */
export function proxy(request: NextRequest) {
  const lang = request.nextUrl.searchParams.get('lang');
  const headers = new Headers(request.headers);
  headers.delete(LOCALE_OVERRIDE_HEADER);
  const search = new URLSearchParams(request.nextUrl.search);
  search.delete('_rsc');
  headers.set(REQUEST_PATH_HEADER, `${request.nextUrl.pathname}${search.size > 0 ? `?${search}` : ''}`);
  if (!isLocale(lang)) return NextResponse.next({request: {headers}});
  headers.set(LOCALE_OVERRIDE_HEADER, lang);
  const response = NextResponse.next({request: {headers}});
  if (request.cookies.get(LOCALE_COOKIE)?.value !== lang) {
    response.cookies.set(LOCALE_COOKIE, lang, {path: '/', maxAge: LOCALE_COOKIE_MAX_AGE, sameSite: 'lax'});
  }
  return response;
}

export const config = {
  matcher: [
    '/(dc|admin|department|corporate|agency|account|notifications|workspace)/:path*',
    {
      source: '/((?!api/|_next/static|_next/image|gallery/|icons/|illustrations/|og/|refdjksvbhdvhvdbbfdvsb/|sw\\.js|favicon\\.ico|logo\\.png).*)',
      has: [{type: 'query', key: 'lang'}],
    },
  ],
};
