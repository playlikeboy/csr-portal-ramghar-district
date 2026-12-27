'use client';

import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {Pagination} from '@/components/base/pagination/pagination';
import {fmt} from '@/lib/i18n/config';
import {useT} from '@/lib/i18n/client';

/** Pagination that writes a page query into the URL, keeping every other filter. */
export function UrlPagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  pageKey = 'page',
}: {
  page: number;
  totalPages: number;
  totalItems?: number;
  pageSize?: number;
  pageKey?: string;
}) {
  const router = useRouter();
  const pathname = usePathname() ?? '';
  const params = useSearchParams();
  const t = useT();
  const href = (p: number) => {
    const sp = new URLSearchParams(params.toString());
    if (p <= 1) sp.delete(pageKey);
    else sp.set(pageKey, String(p));
    const qs = sp.toString();
    return `${pathname}${qs ? `?${qs}` : ''}`;
  };
  if (totalPages <= 1) return null;
  const from = totalItems != null && pageSize ? (page - 1) * pageSize + 1 : null;
  const to = totalItems != null && pageSize ? Math.min(totalItems, page * pageSize) : null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {from != null && to != null && totalItems != null ? (
        <span className="text-caption-1-regular text-text-secondary">
          {fmt(t.explore.showingRange, {from, to, total: totalItems})}
        </span>
      ) : (
        <span />
      )}
      <Pagination page={page} totalPages={totalPages} onChange={(p) => router.push(href(p))} aria-label={t.explore.pagination} />
    </div>
  );
}
