'use client';

import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {Pagination} from '@/components/base/pagination/pagination';
import {Select, SelectItem} from '@/components/base/select/select';

const PAGE_SIZE_OPTIONS = [10, 20, 25, 40, 50, 100];

export function UrlPagination({page, pageSize, total}: {page: number; pageSize: number; total: number}) {
  const router = useRouter();
  const pathname = usePathname() ?? '';
  const sp = useSearchParams();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const sizes = Array.from(new Set([...PAGE_SIZE_OPTIONS, pageSize])).sort((a, b) => a - b);

  const href = (p: number, size?: number) => {
    const next = new URLSearchParams(sp.toString());
    if (p <= 1) next.delete('page');
    else next.set('page', String(p));
    if (size && size !== 20) next.set('pageSize', String(size));
    else if (size === 20) next.delete('pageSize');
    const s = next.toString();
    return `${pathname}${s ? `?${s}` : ''}`;
  };

  if (total === 0) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  return (
    <div className="flex w-full min-w-0 max-w-full flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <span className="min-w-0 break-words text-caption-1-regular text-text-secondary">
        Showing {from}–{to} of {total.toLocaleString('en-IN')}
      </span>
      <div className="flex w-full min-w-0 max-w-full flex-wrap items-center gap-3 sm:w-auto">
        <Select
          aria-label="Rows per page"
          size="sm"
          selectedKey={String(pageSize)}
          onSelectionChange={(k) => router.push(href(1, Number(k ?? 20)), {scroll: false})}
          className="w-28 max-w-full shrink-0"
        >
          {sizes.map((n) => (
            <SelectItem key={n} id={String(n)}>
              {n} / page
            </SelectItem>
          ))}
        </Select>
        <div className="min-w-0 w-full max-w-full sm:w-auto sm:min-w-[16rem]">
          <Pagination page={page} totalPages={totalPages} onChange={(p) => router.push(href(p), {scroll: false})} />
        </div>
      </div>
    </div>
  );
}
