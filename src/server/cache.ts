import {unstable_cache} from 'next/cache';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;

function reviveIsoDates<T>(value: T): T {
  if (typeof value === 'string' && ISO_DATE_RE.test(value)) {
    return new Date(value) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => reviveIsoDates(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const rec = value as Record<string, unknown>;
    for (const key of Object.keys(rec)) {
      rec[key] = reviveIsoDates(rec[key]);
    }
  }
  return value;
}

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
} as const;

/**
 * Wraps read queries in Next.js Data Cache (`unstable_cache` backed by Cloudflare R2
 * + Regional Cache + Durable Object Sharded Tag Cache) with ISO-date revival and safe
 * key serialization so Date instances survive JSON round-trips cleanly.
 */
export async function cachedQuery<T>(
  keyParts: string[],
  tags: string[],
  revalidateSeconds: number,
  fn: () => Promise<T>,
): Promise<T> {
  const cached = unstable_cache(fn, ['csr-portal-v1', ...keyParts], {
    revalidate: revalidateSeconds,
    tags,
  });
  const result = await cached();
  return reviveIsoDates(result);
}
