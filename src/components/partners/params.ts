/** URL search-param helpers for filterable admin lists. Pure — safe on server and client. */
export type SearchParams = Record<string, string | string[] | undefined>;

export function getOne(sp: SearchParams, key: string): string | undefined {
  const v = sp[key];
  const s = Array.isArray(v) ? v[0] : v;
  return s && s.trim() ? s.trim() : undefined;
}

/** Multi-value filters are comma-separated in a single param (e.g. ?status=NEW,ACKNOWLEDGED). */
export function getMany(sp: SearchParams, key: string): string[] {
  const v = getOne(sp, key);
  return v ? v.split(',').map((x) => x.trim()).filter(Boolean) : [];
}

export function getPage(sp: SearchParams): number {
  const n = Number(getOne(sp, 'page') ?? '1');
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

export const PAGE_SIZE = 15;

export function paginate<T>(rows: T[], page: number, size = PAGE_SIZE) {
  const totalPages = Math.max(1, Math.ceil(rows.length / size));
  const p = Math.min(page, totalPages);
  return {items: rows.slice((p - 1) * size, p * size), page: p, totalPages, totalItems: rows.length};
}

/** Count occurrences for facet labels like “Verified (4)”. */
export function facetCounts<T>(rows: T[], pick: (r: T) => string | string[] | null | undefined): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of rows) {
    const v = pick(r);
    const vals = Array.isArray(v) ? v : v ? [v] : [];
    for (const k of vals) out[k] = (out[k] ?? 0) + 1;
  }
  return out;
}

export function matchesAny(value: string | null | undefined, selected: string[]) {
  return selected.length === 0 || (value != null && selected.includes(value));
}

export function overlaps(values: string[] | null | undefined, selected: string[]) {
  return selected.length === 0 || (values ?? []).some((v) => selected.includes(v));
}

export function textMatch(q: string | undefined, ...fields: Array<string | null | undefined>) {
  if (!q) return true;
  const needle = q.toLowerCase();
  return fields.some((f) => f?.toLowerCase().includes(needle));
}

/** Serialize search params back to a query string (used to build drill-down hrefs). */
export function withParams(base: string, sp: SearchParams, patch: Record<string, string | undefined>) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    const s = Array.isArray(v) ? v[0] : v;
    if (s) qs.set(k, s);
  }
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined || v === '') qs.delete(k);
    else qs.set(k, v);
  }
  if (!('page' in patch)) qs.delete('page');
  const s = qs.toString();
  return s ? `${base}?${s}` : base;
}
