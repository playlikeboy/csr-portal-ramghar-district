/**
 * Locale settings shared by server and client code.
 * The chosen language lives in the `lang` cookie so the server can render the right text on the first request (no flicker).
 */
export const LOCALES = ['en', 'hi'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';
export const LOCALE_COOKIE = 'lang';
/** Request header set by src/proxy.ts from a `?lang=` query (layouts cannot read search params). */
export const LOCALE_OVERRIDE_HEADER = 'x-lang-override';
/** One year. */
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/** BCP 47 tag for Intl formatting (Indian digit grouping in both languages). */
export const INTL_LOCALE: Record<Locale, string> = {en: 'en-IN', hi: 'hi-IN'};

/**
 * Fill `{name}` placeholders in a dictionary string.
 * Dictionary values stay plain strings so they can be passed from Server to Client Components.
 */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}
