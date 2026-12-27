/**
 * Search, social and structured-data helpers. Pure functions (no request access) so they can be unit tested.
 * Request-aware wrappers live in `src/lib/seo-server.ts`.
 *
 * Indexing: public pages opt in to indexing through `buildPageMetadata()`. Every other page inherits the root
 * layout's `noindex`. Set `SEO_INDEXING=false` to keep the whole site out of search engines (e.g. a staging copy).
 */
import type {Metadata} from 'next';
import type {Locale} from './i18n/config';

export const SITE_NAME = 'Ramgarh CSR Connect';
/** Public URL of the deployed demo, used when APP_URL / BETTER_AUTH_URL are not set. */
export const DEFAULT_SITE_URL = 'https://ramgarh-csr-connect.campusloop.workers.dev';
export const OG_IMAGE = {url: '/og/ramgarh-csr-connect.png', width: 1200, height: 630, alt: 'Ramgarh CSR Connect — District CSR Partnership & Impact Portal'};
export const LOGO_PATH = '/icons/icon-512.png';

/** Origin of the site, without a trailing slash. */
export function siteUrl(): string {
  const raw = process.env.APP_URL || process.env.BETTER_AUTH_URL || DEFAULT_SITE_URL;
  try {
    return new URL(raw).origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

/** `SEO_INDEXING=false` restores site-wide `noindex`. Anything else (or unset) lets public pages be indexed. */
export function isIndexingEnabled(): boolean {
  return process.env.SEO_INDEXING !== 'false';
}

export function absoluteUrl(path: string): string {
  return new URL(path, `${siteUrl()}/`).toString();
}

/** URL of a page in a given language. English is the plain URL; Hindi adds `?lang=hi`. */
export function localizedPath(path: string, locale: Locale): string {
  if (locale === 'en') return path;
  return `${path}${path.includes('?') ? '&' : '?'}lang=${locale}`;
}

/** hreflang alternates: English (and x-default) is the plain URL, Hindi is `?lang=hi`. */
export function languageAlternates(path: string): Record<string, string> {
  return {'en-IN': localizedPath(path, 'en'), 'hi-IN': localizedPath(path, 'hi'), 'x-default': path};
}

export interface PageSeo {
  /** Path of the page, e.g. `/projects`. */
  path: string;
  title: string;
  description: string;
  /** Language of the rendered page. */
  locale: Locale;
  /** True when the language came from `?lang=` (then the canonical URL keeps it). */
  isLangFromQuery?: boolean;
  /** Use the title as-is (no " · Ramgarh CSR Connect" suffix). */
  isAbsoluteTitle?: boolean;
  ogType?: 'website' | 'article';
}

/** Metadata for an indexable public page: robots, canonical, hreflang, Open Graph and Twitter card. */
export function buildPageMetadata({path, title, description, locale, isLangFromQuery, isAbsoluteTitle, ogType = 'website'}: PageSeo): Metadata {
  const canonical = isLangFromQuery ? localizedPath(path, locale) : path;
  const indexable = isIndexingEnabled();
  return {
    title: isAbsoluteTitle ? {absolute: title} : title,
    description,
    alternates: {canonical, languages: languageAlternates(path)},
    robots: indexable
      ? {index: true, follow: true, googleBot: {index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1}}
      : {index: false, follow: false},
    openGraph: {
      type: ogType,
      siteName: SITE_NAME,
      title,
      description,
      url: canonical,
      locale: locale === 'hi' ? 'hi_IN' : 'en_IN',
      alternateLocale: locale === 'hi' ? ['en_IN'] : ['hi_IN'],
      images: [OG_IMAGE],
    },
    twitter: {card: 'summary_large_image', title, description, images: [OG_IMAGE.url]},
  };
}

/* ───────────────────────────── JSON-LD (schema.org) ───────────────────────────── */

export type JsonLd = Record<string, unknown>;

/** Safe to place inside a <script> tag: `<` is escaped so the content can never close the tag. */
export function serializeJsonLd(data: JsonLd | JsonLd[]): string {
  return JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

export function organizationJsonLd(description: string): JsonLd {
  const url = siteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'GovernmentOrganization',
    '@id': `${url}/#organization`,
    name: SITE_NAME,
    url: `${url}/`,
    logo: absoluteUrl(LOGO_PATH),
    description,
    areaServed: {'@type': 'AdministrativeArea', name: 'Ramgarh district, Jharkhand, India'},
    parentOrganization: {
      '@type': 'GovernmentOrganization',
      name: 'Office of the Deputy Commissioner, Ramgarh',
      url: 'https://ramgarh.nic.in/',
    },
  };
}

export function websiteJsonLd(description: string, inLanguage: string[] = ['en-IN', 'hi-IN']): JsonLd {
  const url = siteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${url}/#website`,
    name: SITE_NAME,
    url: `${url}/`,
    description,
    inLanguage,
    publisher: {'@id': `${url}/#organization`},
    potentialAction: {
      '@type': 'SearchAction',
      target: {'@type': 'EntryPoint', urlTemplate: `${url}/projects?q={search_term_string}`},
      'query-input': 'required name=search_term_string',
    },
  };
}

/** Breadcrumb trail. The last item may omit `path` (the current page). */
export function breadcrumbJsonLd(items: Array<{name: string; path?: string}>): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      ...(it.path ? {item: absoluteUrl(it.path)} : {}),
    })),
  };
}

export function projectListJsonLd(name: string, projects: Array<{slug: string; title: string}>): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    numberOfItems: projects.length,
    itemListElement: projects.map((p, i) => ({'@type': 'ListItem', position: i + 1, url: absoluteUrl(`/projects/${p.slug}`), name: p.title})),
  };
}

export interface ProjectPageLd {
  slug: string;
  title: string;
  description: string;
  inLanguage: string;
  dateModified?: Date | string | null;
  datePublished?: Date | string | null;
  /** Village / panchayat (optional), block name. */
  village?: string | null;
  blockName?: string | null;
  /** Only set for non-sensitive sites. */
  lat?: number | string | null;
  lng?: number | string | null;
  sector: string;
}

const iso = (d: Date | string | null | undefined) => (d ? new Date(d).toISOString() : undefined);

/** `WebPage` describing one project, with the place it is in (`contentLocation` → `Place`). */
export function projectPageJsonLd(p: ProjectPageLd): JsonLd {
  const url = absoluteUrl(`/projects/${p.slug}`);
  const site = siteUrl();
  const block = p.blockName ? `${p.blockName} block` : null;
  const placeName = [p.village, block, 'Ramgarh district', 'Jharkhand'].filter(Boolean).join(', ');
  const lat = p.lat === null || p.lat === undefined ? null : Number(p.lat);
  const lng = p.lng === null || p.lng === undefined ? null : Number(p.lng);
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': url,
    url,
    name: p.title,
    description: p.description,
    inLanguage: p.inLanguage,
    isPartOf: {'@id': `${site}/#website`},
    about: {'@type': 'Thing', name: p.sector},
    ...(iso(p.datePublished) ? {datePublished: iso(p.datePublished)} : {}),
    ...(iso(p.dateModified) ? {dateModified: iso(p.dateModified)} : {}),
    contentLocation: {
      '@type': 'Place',
      name: placeName,
      address: {'@type': 'PostalAddress', addressLocality: p.village ?? p.blockName ?? 'Ramgarh', addressRegion: 'Jharkhand', addressCountry: 'IN'},
      containedInPlace: {'@type': 'AdministrativeArea', name: 'Ramgarh district, Jharkhand'},
      ...(lat !== null && lng !== null && Number.isFinite(lat) && Number.isFinite(lng) ? {geo: {'@type': 'GeoCoordinates', latitude: lat, longitude: lng}} : {}),
    },
  };
}

export function faqJsonLd(items: Array<{q: string; a: string[]}>): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {'@type': 'Answer', text: item.a.join(' ')},
    })),
  };
}

export function collectionPageJsonLd({
  path,
  name,
  description,
  inLanguage,
}: {
  path: string;
  name: string;
  description: string;
  inLanguage: string;
}): JsonLd {
  const url = absoluteUrl(path);
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': url,
    url,
    name,
    description,
    inLanguage,
    isPartOf: {'@id': `${siteUrl()}/#website`},
  };
}

export function newsArticleJsonLd({
  id,
  title,
  description,
  datePublished,
  inLanguage,
}: {
  id: string;
  title: string;
  description: string;
  datePublished?: string | null;
  inLanguage: string;
}): JsonLd {
  const url = absoluteUrl(`/news/${id}`);
  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    '@id': url,
    url,
    headline: title,
    description,
    inLanguage,
    ...(datePublished ? {datePublished} : {}),
    publisher: {'@id': `${siteUrl()}/#organization`},
    isPartOf: {'@id': `${siteUrl()}/#website`},
  };
}

/** Keeps a description within the ~160 characters search engines show. */
export function clip(text: string, max = 158): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 20))}…`;
}
