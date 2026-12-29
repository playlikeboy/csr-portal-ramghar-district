import 'server-only';
import {revalidatePath, updateTag} from 'next/cache';
import {CSR_CACHE_TAGS} from './cache';

/** Refreshes every screen that shows a project after a district officer edits, freezes or deletes it. */
export function revalidateProjectViews(id: string, slugs: string[]): void {
  updateTag(CSR_CACHE_TAGS.projects);
  updateTag(CSR_CACHE_TAGS.partners);
  updateTag(CSR_CACHE_TAGS.stats);
  updateTag(CSR_CACHE_TAGS.seo);
  for (const slug of new Set(slugs)) {
    updateTag(CSR_CACHE_TAGS.project(slug));
    revalidatePath(`/projects/${slug}`);
  }
  for (const path of [
    '/',
    '/projects',
    '/map',
    '/impact',
    '/reports',
    '/partners',
    '/sitemap.xml',
    '/admin/dashboard',
    '/admin/projects',
    '/admin/projects/review',
    `/admin/projects/${id}`,
    '/admin/monitoring',
    '/admin/financials',
    '/department/dashboard',
    '/department/projects',
    `/department/projects/${id}`,
    '/dc',
    '/dc/funds',
    '/dc/projects',
    '/dc/monitoring',
    '/dc/register',
  ]) {
    revalidatePath(path);
  }
}

/** Refreshes the screens that show the district CSR bank ledger. */
export function revalidateFundViews(): void {
  updateTag(CSR_CACHE_TAGS.projects);
  updateTag(CSR_CACHE_TAGS.partners);
  updateTag(CSR_CACHE_TAGS.stats);
  for (const path of ['/dc', '/dc/funds', '/dc/projects', '/dc/register', '/admin/dashboard', '/admin/projects', '/admin/corporates', '/admin/audit-logs', '/corporate/dashboard', '/corporate/funds', '/partners', '/']) {
    revalidatePath(path);
  }
}
