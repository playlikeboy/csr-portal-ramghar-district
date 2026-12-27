'use client';

import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {Pagination} from '@/components/base/pagination/pagination';
import {Select, SelectItem} from '@/components/base/select/select';
import {Tab, TabList, Tabs} from '@/components/base/tabs/tabs';

/** Stage tabs bound to ?tab= with live counts. */
export function UrlTabs({tabs, value}: {tabs: Array<{value: string; label: string; count: number}>; value: string}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (
    <Tabs
      selectedKey={value}
      onSelectionChange={(k) => {
        const v = String(k);
        const next = new URLSearchParams(params.toString());
        if (v === 'all') next.delete('tab');
        else next.set('tab', v);
        next.delete('page');
        const s = next.toString();
        router.push(s ? `${pathname}?${s}` : pathname, {scroll: false});
      }}
    >
      <TabList aria-label="Proposal stage filter" className="overflow-x-auto">
        {tabs.map((t) => (
          <Tab key={t.value} id={t.value} count={t.count}>
            {t.label}
          </Tab>
        ))}
      </TabList>
    </Tabs>
  );
}

/** Pagination bound to ?page= and ?pageSize=. */
export function UrlPagination({page, pageSize, totalItems}: {page: number; pageSize: number; totalItems: number}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const go = (p: number, size = pageSize) => {
    const next = new URLSearchParams(params.toString());
    next.set('page', String(p));
    next.set('pageSize', String(size));
    router.push(`${pathname}?${next.toString()}`, {scroll: false});
  };
  if (totalItems <= pageSize && page === 1) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Pagination page={page} totalPages={totalPages} onChange={(p) => go(p)} />
      <div className="flex items-center gap-2">
        <span className="text-caption-1-regular text-text-secondary">Rows</span>
        <div className="w-24">
          <Select
            aria-label="Rows per page"
            size="sm"
            selectedKey={String(pageSize)}
            onSelectionChange={(k) => {
              if (k) go(1, Number(k));
            }}
          >
            <SelectItem id="10">10</SelectItem>
            <SelectItem id="20">20</SelectItem>
            <SelectItem id="50">50</SelectItem>
          </Select>
        </div>
      </div>
    </div>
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
    next.delete('page');
    return `${pathname}?${next.toString()}`;
  };
  return (
    <Tabs selectedKey={value} onSelectionChange={(k) => router.push(href(String(k)), {scroll: false})}>
      <TabList aria-label="Section tabs" className="overflow-x-auto">
        {tabs.map((t) => (
          <Tab key={t.value} id={t.value} count={t.count}>
            {t.label}
          </Tab>
        ))}
      </TabList>
    </Tabs>
  );
}
