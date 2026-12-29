import 'server-only';
import {CSR_CACHE_TAGS, cachedQuery} from './cache';

const WATCHED = [
  CSR_CACHE_TAGS.projects,
  CSR_CACHE_TAGS.partners,
  CSR_CACHE_TAGS.stats,
  CSR_CACHE_TAGS.stories,
  CSR_CACHE_TAGS.gallery,
  CSR_CACHE_TAGS.awards,
  CSR_CACHE_TAGS.news,
  CSR_CACHE_TAGS.homeShowcase,
];
const ONE_DAY = 86_400;

/**
 * A stamp that changes whenever published data changes: the write that clears those cache tags clears this too.
 * A page is sent with the stamp of its data and later compares it with `/api/live`. It never touches the database.
 */
export function getLiveStamp(): Promise<string> {
  return cachedQuery(['live-stamp'], WATCHED, ONE_DAY, async () => new Date().toISOString());
}
