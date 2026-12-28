'use client';

import {useMemo, useState} from 'react';
import {QuickSearch} from '@/components/search/quick-search';
import {useLocale, useT} from '@/lib/i18n/client';
import type {SearchData, SearchEntry} from '@/lib/site-search';
import {SEARCH_PAGES, navLabel} from './public-nav';

type LoadState = {status: 'idle' | 'loading' | 'failed'} | {status: 'ready'; data: SearchData};

async function fetchSearchData(): Promise<SearchData> {
  const response = await fetch('/api/search');
  if (!response.ok) throw new Error(`Search data request failed with ${response.status}`);
  return (await response.json()) as SearchData;
}

/** Quick search over public pages, projects, sectors, blocks and news. Records load the first time it opens. */
export function PublicSearch({className}: {className?: string}) {
  const t = useT();
  const isHi = useLocale() === 'hi';
  const [load, setLoad] = useState<LoadState>({status: 'idle'});

  const loadRecords = () => {
    if (load.status === 'loading' || load.status === 'ready') return;
    setLoad({status: 'loading'});
    // If this fails, pages and the full register search still work, and opening again retries.
    fetchSearchData().then(
      (data) => setLoad({status: 'ready', data}),
      () => setLoad({status: 'failed'}),
    );
  };

  const entries = useMemo((): SearchEntry[] => {
    const pages = SEARCH_PAGES.map((page): SearchEntry => ({
      href: page.href,
      label: navLabel(page, isHi),
      group: 'page',
      keywords: `${page.labelEn} ${page.labelHi}`,
    }));
    if (load.status !== 'ready') return pages;
    const {projects, news} = load.data;
    const sectorLabel = (sector: string) => (t.tax.sectors as Record<string, {label: string}>)[sector]?.label ?? sector;
    return [
      ...pages,
      ...projects.map((p): SearchEntry => ({
        href: `/projects/${p.slug}`,
        label: p.title,
        group: 'project',
        hint: p.block,
        keywords: `${p.reference} ${p.place} ${sectorLabel(p.sector)}`,
      })),
      ...[...new Set(projects.map((p) => p.sector))].map((sector): SearchEntry => ({
        href: `/projects?sector=${encodeURIComponent(sector)}`,
        label: sectorLabel(sector),
        group: 'sector',
        hint: String(projects.filter((p) => p.sector === sector).length),
      })),
      ...[...new Set(projects.map((p) => p.block))].map((block): SearchEntry => ({
        href: `/projects?block=${encodeURIComponent(block)}`,
        label: block,
        group: 'block',
        hint: String(projects.filter((p) => p.block === block).length),
      })),
      ...news.map((n): SearchEntry => ({
        href: `/news/${n.id}`,
        label: isHi && n.titleHi ? n.titleHi : n.title,
        group: 'news',
        keywords: `${n.title} ${n.titleHi ?? ''}`,
      })),
    ];
  }, [load, isHi, t]);

  // Offer the full register search unless we know the register is empty.
  const isRegisterEmpty = load.status === 'ready' && load.data.projects.length === 0;

  return (
    <QuickSearch
      className={className}
      entries={entries}
      isLoading={load.status === 'loading'}
      hasFailed={load.status === 'failed'}
      onOpen={loadRecords}
      label={isHi ? 'पोर्टल में खोजें' : 'Search the portal'}
      placeholder={isHi ? 'परियोजना, गाँव, प्रखंड या पेज खोजें…' : 'Search projects, villages, blocks or pages…'}
      fullSearchHref={isRegisterEmpty ? undefined : (query) => `/projects?q=${encodeURIComponent(query)}`}
    />
  );
}
