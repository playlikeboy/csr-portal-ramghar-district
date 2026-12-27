'use client';

import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {Pagination} from '@/components/base/pagination/pagination';

/** URL-based pagination (?page=N) that keeps all active filters. */
export function Paginator({
  page,
  totalItems,
  pageSize,
  pageKey = 'page',
}: {
  page: number;
  totalItems: number;
  pageSize: number;
  pageKey?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  if (totalItems <= pageSize) return null;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const href = (p: number) => {
    const next = new URLSearchParams(params.toString());
    if (p <= 1) next.delete(pageKey);
    else next.set(pageKey, String(p));
    const s = next.toString();
    return s ? `${pathname}?${s}` : pathname;
  };
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(totalItems, page * pageSize);
  return (
    <div className="flex w-full min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <span className="text-caption-1-regular text-text-secondary">
        Showing {from}–{to} of {totalItems.toLocaleString('en-IN')}
      </span>
      <div className="max-w-full overflow-x-auto">
        <Pagination page={page} totalPages={totalPages} onChange={(p) => router.push(href(p))} />
      </div>
    </div>
  );
}
