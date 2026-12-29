'use client';

import {Children, useMemo, useState, type ReactNode} from 'react';
import {Pagination} from '@/components/base/pagination/pagination';
import {Select, SelectItem} from '@/components/base/select/select';
import {SimpleTable} from '@/components/ui/simple-table';
import {paginateItems} from '@/lib/paginate';
import {cx} from '@/utils/cx';

function itemKey(item: unknown, index: number): string {
  if (item && typeof item === 'object' && 'id' in item && (item as {id: unknown}).id != null) {
    return String((item as {id: unknown}).id);
  }
  if (item && typeof item === 'object' && 'key' in item && (item as {key: unknown}).key != null) {
    return String((item as {key: unknown}).key);
  }
  return String(index);
}

function resetFingerprint<T>(items: T[], pageSize: number): string {
  if (items.length === 0) return `0:${pageSize}`;
  return `${items.length}:${itemKey(items[0], 0)}:${itemKey(items[items.length - 1], items.length - 1)}:${pageSize}`;
}

/** Client-side paging for filtered boards. Resets to page 1 when the list identity changes. */
export function usePagedList<T>(items: T[], pageSize = 12) {
  const [page, setPage] = useState(1);
  const fingerprint = resetFingerprint(items, pageSize);
  const [seenFingerprint, setSeenFingerprint] = useState(fingerprint);
  if (seenFingerprint !== fingerprint) {
    setSeenFingerprint(fingerprint);
    setPage(1);
  }

  const sliced = useMemo(() => paginateItems(items, page, pageSize), [items, page, pageSize]);

  return {
    items: sliced.items,
    page: sliced.page,
    setPage,
    pageSize: sliced.pageSize,
    total: sliced.total,
    totalPages: sliced.totalPages,
    from: sliced.from,
    to: sliced.to,
  };
}

export function ListPagination({
  page,
  totalPages,
  total,
  pageSize,
  onChange,
  sizes,
  isHi = false,
  className,
}: {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  onChange: (page: number) => void;
  /** Lets the reader choose how many rows a page holds. The bar then stays visible for a single page too. */
  sizes?: {options: number[]; onChange: (pageSize: number) => void};
  isHi?: boolean;
  className?: string;
}) {
  if (sizes ? total === 0 : totalPages <= 1) return null;
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <div className={className ?? 'flex w-full min-w-0 max-w-full flex-col gap-3 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between'}>
      <span className="min-w-0 break-words text-caption-1-regular text-text-secondary">
        {isHi ? `${total} में से ${from}–${to}` : `Showing ${from}–${to} of ${total.toLocaleString('en-IN')}`}
      </span>
      <div className="flex w-full min-w-0 max-w-full flex-wrap items-center gap-3 sm:w-auto">
        {sizes ? (
          <Select aria-label={isHi ? 'प्रति पेज पंक्तियाँ' : 'Rows per page'} size="sm" selectedKey={String(pageSize)} onSelectionChange={(k) => sizes.onChange(Number(k ?? pageSize))} className="w-28 max-w-full shrink-0">
            {sizes.options.map((n) => (
              <SelectItem key={n} id={String(n)}>
                {isHi ? `${n} / पेज` : `${n} / page`}
              </SelectItem>
            ))}
          </Select>
        ) : null}
        {totalPages > 1 ? (
          <div className="min-w-0 w-full max-w-full sm:w-auto sm:min-w-[16rem]">
            <Pagination page={page} totalPages={totalPages} onChange={onChange} aria-label={isHi ? 'पेज' : 'Pages'} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** Paginates already-rendered server nodes without moving the page chrome into a table. */
export function ClientPagedNodes({
  children,
  pageSize = 12,
  isHi = false,
  className,
  as: Wrapper = 'div',
}: {
  children: ReactNode;
  pageSize?: number;
  isHi?: boolean;
  className?: string;
  /** Use `ul` when the children are list items. */
  as?: 'div' | 'ul';
}) {
  const nodes = Children.toArray(children);
  const paged = usePagedList(nodes, pageSize);
  if (nodes.length === 0) return null;
  return (
    <>
      <Wrapper className={cx('min-w-0 max-w-full', className)}>{paged.items}</Wrapper>
      <ListPagination
        page={paged.page}
        totalPages={paged.totalPages}
        total={paged.total}
        pageSize={paged.pageSize}
        onChange={paged.setPage}
        isHi={isHi}
      />
    </>
  );
}

/** Client pager for server-rendered SimpleTable rows. */
export function PagedTable({
  headers,
  children,
  pageSize = 20,
  ariaLabel,
}: {
  headers: ReactNode[];
  children: ReactNode;
  pageSize?: number;
  ariaLabel?: string;
}) {
  const nodes = Children.toArray(children);
  const paged = usePagedList(nodes, pageSize);
  if (nodes.length === 0) return null;
  return (
    <>
      <SimpleTable headers={headers} ariaLabel={ariaLabel}>
        {paged.items}
      </SimpleTable>
      <ListPagination
        page={paged.page}
        totalPages={paged.totalPages}
        total={paged.total}
        pageSize={paged.pageSize}
        onChange={paged.setPage}
      />
    </>
  );
}
