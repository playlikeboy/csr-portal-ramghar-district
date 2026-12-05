'use client';

import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {Pagination} from '@astryxdesign/core/Pagination';
import {useT} from '@/lib/i18n/client';

/** Pagination that writes ?page= into the URL, keeping every other filter. */
export function UrlPagination({page, totalPages, totalItems, pageSize}: {page: number; totalPages: number; totalItems: number; pageSize: number}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const t = useT();
  const href = (p: number) => {
    const sp = new URLSearchParams(params.toString());
    if (p <= 1) sp.delete('page');
    else sp.set('page', String(p));
    const qs = sp.toString();
    return `${pathname}${qs ? `?${qs}` : ''}`;
  };
  if (totalPages <= 1) return null;
  return <Pagination page={page} totalPages={totalPages} totalItems={totalItems} pageSize={pageSize} getPageHref={href} onChange={(p) => router.push(href(p))} label={t.explore.pagination} />;
}
