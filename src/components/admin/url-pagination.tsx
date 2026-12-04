'use client';

import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {Pagination} from '@astryxdesign/core/Pagination';
import {HStack} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';

/** Pagination that writes ?page= / ?pageSize= into the URL, preserving all filters. */
export function UrlPagination({page, pageSize, total}: {page: number; pageSize: number; total: number}) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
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
    <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
      <Text type="supporting" size="sm">
        Showing {from}–{to} of {total.toLocaleString('en-IN')}
      </Text>
      <Pagination
        page={page}
        totalItems={total}
        pageSize={pageSize}
        pageSizeOptions={[10, 20, 50, 100]}
        onChange={(p) => router.push(href(p), {scroll: false})}
        onPageSizeChange={(s) => router.push(href(1, s), {scroll: false})}
        getPageHref={(p) => href(p)}
        size="sm"
      />
    </HStack>
  );
}
