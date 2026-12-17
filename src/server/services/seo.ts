import 'server-only';
import {and, desc, inArray, isNull, max} from 'drizzle-orm';
import {CSR_CACHE_TAGS, cachedQuery} from '../cache';
import {getDb, schema} from '../db';
import {PUBLIC_STATUSES} from '../workflow';

/** Public project pages for the sitemap and the /projects ItemList (slug, title, last change). */
export async function getPublicProjectIndex(): Promise<Array<{slug: string; title: string; updatedAt: Date}>> {
  return cachedQuery(
    ['public-project-index'],
    [CSR_CACHE_TAGS.projects, CSR_CACHE_TAGS.seo],
    300,
    () =>
      getDb()
        .select({slug: schema.project.slug, title: schema.project.title, updatedAt: schema.project.updatedAt})
        .from(schema.project)
        .where(and(inArray(schema.project.status, [...PUBLIC_STATUSES]), isNull(schema.project.deletedAt)))
        .orderBy(desc(schema.project.updatedAt)),
  );
}

/** When any public project last changed (real data, shown as "Project data last updated"). Null when there are none. */
export async function getPublicDataUpdatedAt(): Promise<Date | null> {
  const iso = await cachedQuery(
    ['public-data-updated-at'],
    [CSR_CACHE_TAGS.projects, CSR_CACHE_TAGS.seo],
    300,
    async () => {
      const [row] = await getDb()
        .select({at: max(schema.project.updatedAt)})
        .from(schema.project)
        .where(and(inArray(schema.project.status, [...PUBLIC_STATUSES]), isNull(schema.project.deletedAt)));
      return row?.at ? new Date(row.at).toISOString() : null;
    },
  );
  return iso ? new Date(iso) : null;
}
