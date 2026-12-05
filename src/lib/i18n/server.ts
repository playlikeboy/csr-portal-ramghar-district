import 'server-only';
import {cache} from 'react';
import {cookies} from 'next/headers';
import {DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, type Locale} from './config';
import {DICTIONARIES, type Dict} from './dictionaries';

/** The visitor's language, from the `lang` cookie. Cached per request. */
export const getLocale = cache(async (): Promise<Locale> => {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
});

/** Dictionary for the current request. Use in Server Components, layouts and generateMetadata. */
export async function getT(): Promise<Dict> {
  return DICTIONARIES[await getLocale()];
}

export {fmt} from './config';
