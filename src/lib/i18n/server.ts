import 'server-only';
import {cache} from 'react';
import {cookies, headers} from 'next/headers';
import {DEFAULT_LOCALE, LOCALE_COOKIE, LOCALE_OVERRIDE_HEADER, isLocale, type Locale} from './config';
import {DICTIONARIES, type Dict} from './dictionaries';

/**
 * Language forced by the URL (`?lang=hi` / `?lang=en`). `src/proxy.ts` copies the query value into a request
 * header so layouts (which cannot read search params) see it too. Cached per request.
 */
export const getLocaleOverride = cache(async (): Promise<Locale | null> => {
  const value = (await headers()).get(LOCALE_OVERRIDE_HEADER);
  return isLocale(value) ? value : null;
});

/** The visitor's language: `?lang=` first, then the `lang` cookie, then English. Cached per request. */
export const getLocale = cache(async (): Promise<Locale> => {
  const override = await getLocaleOverride();
  if (override) return override;
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
});

/** Dictionary for the current request. Use in Server Components, layouts and generateMetadata. */
export async function getT(): Promise<Dict> {
  return DICTIONARIES[await getLocale()];
}

/** Pure static dictionary lookup (safe in ISR/static routes without touching cookies or headers). */
export function getStaticT(locale: Locale = DEFAULT_LOCALE): Dict {
  return DICTIONARIES[locale];
}

export {fmt} from './config';
