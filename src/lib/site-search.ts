/** Matching for the quick search. Pure functions, so they run in the browser and in unit tests. */

export type SearchGroup = 'page' | 'project' | 'sector' | 'block' | 'news';

export interface SearchEntry {
  /** Destination. Also the entry's unique key. */
  href: string;
  label: string;
  group: SearchGroup;
  /** Short muted text at the end of the row. */
  hint?: string;
  /** Extra text that should match but is not shown. */
  keywords?: string;
}

/** What `/api/search` returns: public records only. */
export interface SearchData {
  projects: Array<{slug: string; title: string; reference: string; block: string; sector: string; place: string}>;
  news: Array<{id: string; title: string; titleHi: string | null}>;
}

const MAX_PER_GROUP = 6;

const normalize = (text: string): string => text.normalize('NFC').toLocaleLowerCase('en-IN');

function scoreEntry(entry: SearchEntry, query: string, words: readonly string[]): number | null {
  const label = normalize(entry.label);
  const all = `${label} ${normalize(entry.hint ?? '')} ${normalize(entry.keywords ?? '')}`;
  if (!words.every((word) => all.includes(word))) return null;
  if (label.startsWith(query)) return 3;
  if (label.split(/\s+/).some((word) => word.startsWith(words[0]!))) return 2;
  return words.every((word) => label.includes(word)) ? 1 : 0;
}

/**
 * Entries that contain every word of the query, best label match first, capped per group.
 * An empty query returns the pages only, as a starting menu.
 */
export function searchEntries(entries: readonly SearchEntry[], rawQuery: string, maxPerGroup = MAX_PER_GROUP): SearchEntry[] {
  const query = normalize(rawQuery.trim());
  if (!query) return entries.filter((entry) => entry.group === 'page');
  const words = query.split(/\s+/);
  const ranked = entries
    .map((entry) => ({entry, score: scoreEntry(entry, query, words)}))
    .filter((x): x is {entry: SearchEntry; score: number} => x.score !== null)
    .sort((a, b) => b.score - a.score);
  const taken = new Map<SearchGroup, number>();
  return ranked.flatMap(({entry}) => {
    const count = taken.get(entry.group) ?? 0;
    if (count >= maxPerGroup) return [];
    taken.set(entry.group, count + 1);
    return [entry];
  });
}
