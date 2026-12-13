'use client';

import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {Pagination} from '@/components/base/pagination/pagination';

/** URL-based pagination (?page=N) that keeps all active filters. */
export function Paginator({page, totalItems, pageSize}: {page: number; totalItems: number; pageSize: number}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  if (totalItems <= pageSize) return null;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const href = (p: number) => {
    const next = new URLSearchParams(params.toString());
    if (p <= 1) next.delete('page');
    else next.set('page', String(p));
    const s = next.toString();
    return s ? `${pathname}?${s}` : pathname;
  };
  return <Pagination page={page} totalPages={totalPages} onChange={(p) => router.push(href(p))} />;
}
