'use client';

import {createContext, useContext, type ReactNode} from 'react';
import {DEFAULT_LOCALE, type Locale} from './config';
import {DICTIONARIES, type Dict} from './dictionaries';

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

/** Set once in the root layout with the locale read from the cookie on the server. */
export function I18nProvider({locale, children}: {locale: Locale; children: ReactNode}) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale(): Locale {
  return useContext(LocaleContext);
}

/** Dictionary for Client Components. */
export function useT(): Dict {
  return DICTIONARIES[useContext(LocaleContext)];
}

export {fmt} from './config';
