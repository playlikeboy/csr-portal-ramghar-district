/** Shared page math for server lists and client boards. */

export function parsePage(raw: string | string[] | undefined, fallback = 1): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const n = Number(value ?? fallback);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : fallback;
}

export function paginateItems<T>(items: T[], page: number, pageSize: number) {
  const total = items.length;
  const size = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(total / size) || 1);
  const current = Math.min(Math.max(1, page), totalPages);
  const start = (current - 1) * size;
  return {
    items: items.slice(start, start + size),
    page: current,
    pageSize: size,
    total,
    totalPages,
    from: total === 0 ? 0 : start + 1,
    to: Math.min(total, start + size),
  };
}
