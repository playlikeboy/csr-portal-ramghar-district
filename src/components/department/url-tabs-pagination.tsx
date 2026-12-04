'use client';

import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {TabList, Tab} from '@astryxdesign/core/TabList';
import {Pagination} from '@astryxdesign/core/Pagination';
import {Badge} from '@astryxdesign/core/Badge';

/** Stage tabs bound to ?tab= with live counts. */
export function UrlTabs({tabs, value}: {tabs: Array<{value: string; label: string; count: number}>; value: string}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (
    <TabList
      value={value}
      hasDivider
      onChange={(v) => {
        const next = new URLSearchParams(params.toString());
        if (v === 'all') next.delete('tab');
        else next.set('tab', v);
        next.delete('page');
        router.push(`${pathname}?${next.toString()}`, {scroll: false});
      }}>
      {tabs.map((t) => (
        <Tab key={t.value} value={t.value} label={t.label} endContent={<Badge label={String(t.count)} />} />
      ))}
    </TabList>
  );
}

/** Pagination bound to ?page= and ?pageSize=. */
export function UrlPagination({page, pageSize, totalItems}: {page: number; pageSize: number; totalItems: number}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const go = (p: number, size = pageSize) => {
    const next = new URLSearchParams(params.toString());
    next.set('page', String(p));
    next.set('pageSize', String(size));
    router.push(`${pathname}?${next.toString()}`, {scroll: false});
  };
  if (totalItems <= pageSize && page === 1) return null;
  return (
    <Pagination
      page={page}
      pageSize={pageSize}
      totalItems={totalItems}
      onChange={(p) => go(p)}
      pageSizeOptions={[10, 20, 50]}
      onPageSizeChange={(s) => go(1, s)}
      label="Project list pages"
    />
  );
}

/** Tabs that navigate via ?<param>= links (server-rendered panels). */
export function LinkTabs({tabs, value, param = 'view'}: {tabs: Array<{value: string; label: string; count?: number}>; value: string; param?: string}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const href = (v: string) => {
    const next = new URLSearchParams(params.toString());
    next.set(param, v);
    return `${pathname}?${next.toString()}`;
  };
  return (
    <TabList value={value} hasDivider onChange={(v) => router.push(href(v), {scroll: false})}>
      {tabs.map((t) => (
        <Tab key={t.value} value={t.value} label={t.label} endContent={t.count !== undefined ? <Badge label={String(t.count)} /> : undefined} />
      ))}
    </TabList>
  );
}
