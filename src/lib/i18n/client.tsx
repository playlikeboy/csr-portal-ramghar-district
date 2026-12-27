'use client';

import {createContext, useContext, useEffect, useSyncExternalStore, type ReactNode} from 'react';
import {DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, type Locale} from './config';
import {DICTIONARIES, type Dict} from './dictionaries';

interface LocaleState {
  locale: Locale;
  setLocale: (next: Locale) => void;
}

const LocaleContext = createContext<LocaleState>({
  locale: DEFAULT_LOCALE,
  setLocale: () => undefined,
});

const localeListeners = new Set<() => void>();
let overrideLocale: Locale | null = null;

function subscribeLocale(cb: () => void) {
  localeListeners.add(cb);
  return () => localeListeners.delete(cb);
}

function readClientLocaleSnapshot(): Locale {
  if (overrideLocale) return overrideLocale;
  if (typeof window === 'undefined') return DEFAULT_LOCALE;
  const qp = new URLSearchParams(window.location.search).get('lang');
  if (isLocale(qp)) return qp;
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${LOCALE_COOKIE}=([^;]+)`));
  const cookieVal = match ? decodeURIComponent(match[1]!) : null;
  return isLocale(cookieVal) ? cookieVal : DEFAULT_LOCALE;
}

function notifyLocaleChange(next: Locale) {
  overrideLocale = next;
  for (const listener of localeListeners) listener();
}

/** Syncs client locale from initial SSR prop, `?lang=`, or `lang` cookie without forcing dynamic SSR on ISR pages. */
export function I18nProvider({locale: initialLocale, children}: {locale: Locale; children: ReactNode}) {
  const locale = useSyncExternalStore(
    subscribeLocale,
    readClientLocaleSnapshot,
    () => initialLocale,
  );

  useEffect(() => {
    document.documentElement.lang = locale === 'hi' ? 'hi-IN' : 'en-IN';
  }, [locale]);

  return <LocaleContext.Provider value={{locale, setLocale: notifyLocaleChange}}>{children}</LocaleContext.Provider>;
}

export function useLocale(): Locale {
  return useContext(LocaleContext).locale;
}

export function useLocaleSetter(): (next: Locale) => void {
  return useContext(LocaleContext).setLocale;
}

/** Dictionary for Client Components. */
export function useT(): Dict {
  return DICTIONARIES[useContext(LocaleContext).locale];
}

export {fmt} from './config';
