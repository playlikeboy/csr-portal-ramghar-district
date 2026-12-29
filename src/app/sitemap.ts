import type {MetadataRoute} from 'next';
import {absoluteUrl, isIndexingEnabled, localizedPath} from '@/lib/seo';
import {getPublicNews} from '@/server/services/portal-content';
import {getPublicProjectIndex} from '@/server/services/seo';

/** Public, indexable pages. Workspaces, sign-in pages and the hidden handover path are never listed. */
const STATIC_PAGES: Array<{path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']}> = [
  {path: '/', priority: 1, changeFrequency: 'daily'},
  {path: '/schemes', priority: 0.9, changeFrequency: 'daily'},
  {path: '/projects', priority: 0.9, changeFrequency: 'daily'},
  {path: '/map', priority: 0.7, changeFrequency: 'weekly'},
  {path: '/impact', priority: 0.7, changeFrequency: 'weekly'},
  {path: '/partners', priority: 0.6, changeFrequency: 'weekly'},
  {path: '/reports', priority: 0.6, changeFrequency: 'weekly'},
  {path: '/success-stories', priority: 0.8, changeFrequency: 'weekly'},
  {path: '/awards', priority: 0.7, changeFrequency: 'weekly'},
  {path: '/news', priority: 0.7, changeFrequency: 'daily'},
  {path: '/gallery', priority: 0.7, changeFrequency: 'weekly'},
  {path: '/about', priority: 0.7, changeFrequency: 'monthly'},
  {path: '/csr-calculator', priority: 0.7, changeFrequency: 'monthly'},
  {path: '/suggest', priority: 0.6, changeFrequency: 'monthly'},
  {path: '/contact', priority: 0.4, changeFrequency: 'yearly'},
  {path: '/sitemap', priority: 0.4, changeFrequency: 'monthly'},
  {path: '/accessibility', priority: 0.3, changeFrequency: 'yearly'},
  {path: '/privacy', priority: 0.3, changeFrequency: 'yearly'},
  {path: '/terms', priority: 0.3, changeFrequency: 'yearly'},
];

// Built per request from the database (works on Cloudflare without a build-time DB). Cache headers: next.config.ts.
export const revalidate = 300;

function entry(path: string, extra: Partial<MetadataRoute.Sitemap[number]>): MetadataRoute.Sitemap[number] {
  return {
    url: absoluteUrl(path),
    alternates: {languages: {'en-IN': absoluteUrl(localizedPath(path, 'en')), 'hi-IN': absoluteUrl(localizedPath(path, 'hi'))}},
    ...extra,
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!isIndexingEnabled()) return [];
  const [projects, news] = await Promise.all([getPublicProjectIndex().catch(() => []), getPublicNews().catch(() => [])]);
  const newest = projects[0]?.updatedAt;
  const dataPages = new Set(['/', '/projects', '/map', '/impact', '/partners', '/reports']);
  return [
    ...STATIC_PAGES.map((p) => entry(p.path, {priority: p.priority, changeFrequency: p.changeFrequency, ...(newest && dataPages.has(p.path) ? {lastModified: newest} : {})})),
    ...projects.map((p) => entry(`/projects/${p.slug}`, {lastModified: p.updatedAt, changeFrequency: 'weekly', priority: 0.8})),
    ...news.map((item) => entry(`/news/${item.id}`, {lastModified: item.publishedDate, changeFrequency: 'weekly', priority: 0.6})),
  ];
}
