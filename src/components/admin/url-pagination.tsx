'use client';

import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {Pagination} from '@/components/base/pagination/pagination';
import {Select, SelectItem} from '@/components/base/select/select';

export function UrlPagination({page, pageSize, total}: {page: number; pageSize: number; total: number}) {
  const router = useRouter();
  const pathname = usePathname() ?? '';
  const sp = useSearchParams();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const href = (p: number, size?: number) => {
    const next = new URLSearchParams(sp.toString());
    if (p <= 1) next.delete('page');
    else next.set('page', String(p));
    if (size && size !== 20) next.set('pageSize', String(size));
    else if (size === 20) next.delete('pageSize');
    const s = next.toString();
    return `${pathname}${s ? `?${s}` : ''}`;
  };

  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-caption-1-regular text-text-secondary">
        Showing {from}–{to} of {total.toLocaleString('en-IN')}
      </span>
      <div className="flex flex-wrap items-center gap-3">
        <Select
          aria-label="Rows per page"
          size="sm"
          selectedKey={String(pageSize)}
          onSelectionChange={(k) => router.push(href(1, Number(k ?? 20)), {scroll: false})}
          className="w-24"
        >
          {[10, 20, 50, 100].map((n) => (
            <SelectItem key={n} id={String(n)}>
              {n} / page
            </SelectItem>
          ))}
        </Select>
        <Pagination page={page} totalPages={totalPages} onChange={(p) => router.push(href(p), {scroll: false})} />
      </div>
    </div>
  );
}
