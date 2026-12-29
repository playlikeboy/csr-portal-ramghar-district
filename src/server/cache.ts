import {unstable_cache} from 'next/cache';

export const CSR_CACHE_TAGS = {
  projects: 'csr:projects',
  project: (slugOrId: string) => `csr:project:${slugOrId}`,
  blocks: 'csr:blocks',
  partners: 'csr:partners',
  stats: 'csr:stats',
  stories: 'csr:stories',
  gallery: 'csr:gallery',
  awards: 'csr:awards',
  news: 'csr:news',
  seo: 'csr:seo',
  homeShowcase: 'csr:home-showcase',
  schemes: 'csr:schemes',
} as const;

/**
 * Wraps read queries in Next.js Data Cache (`unstable_cache` backed by Cloudflare R2
 * + Regional Cache + Durable Object Sharded Tag Cache).
 * ISO-8601 string fields stay strings so callers using string methods never break after JSON round-trips.
 */
export async function cachedQuery<T>(
  keyParts: string[],
  tags: string[],
  revalidateSeconds: number,
  fn: () => Promise<T>,
): Promise<T> {
  const cached = unstable_cache(fn, ['csr-portal-v2', ...keyParts], {
    revalidate: revalidateSeconds,
    tags,
  });
  return cached();
}
