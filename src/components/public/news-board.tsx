'use client';

import {useMemo, useState} from 'react';
import Link from 'next/link';
import {useSearchParams} from 'next/navigation';
import {RiArrowRightUpLine, RiCalendarLine, RiExternalLinkLine, RiNotification3Line} from '@remixicon/react';
import {EmptyStateCard, ToneChip} from '@/components/ui/common';
import {formatDate} from '@/lib/format';
import {useLocale} from '@/lib/i18n/client';
import {cx} from '@/utils/cx';

export interface PublicNewsRow {
  id: string;
  title: string;
  titleHi: string | null;
  category: string;
  summary: string;
  summaryHi: string | null;
  publishedDate: string;
  referenceCode: string | null;
  linkUrl: string | null;
  isPinned: boolean;
}

const CATEGORY_META: Record<
  string,
  {en: string; hi: string; tone: 'neutral' | 'info' | 'warning' | 'success' | 'accent'}
> = {
  ALL: {en: 'All Updates', hi: 'सभी अपडेट', tone: 'neutral'},
  CIRCULAR: {en: 'Circular', hi: 'परिपत्र', tone: 'info'},
  NOTICE: {en: 'Notice', hi: 'सूचना', tone: 'warning'},
  EVENT: {en: 'Event', hi: 'कार्यक्रम', tone: 'accent'},
  UPDATE: {en: 'Update', hi: 'अपडेट', tone: 'success'},
};

export function NewsBoard({items}: {items: PublicNewsRow[]}) {
  const locale = useLocale();
  const isHi = locale === 'hi';
  const sp = useSearchParams();
  const initialCat = sp.get('category')?.trim().toUpperCase() || 'ALL';
  const [activeCat, setActiveCat] = useState<string>(initialCat);

  const categories = ['ALL', 'CIRCULAR', 'NOTICE', 'EVENT', 'UPDATE'];
  const filtered = useMemo(
    () => items.filter((item) => activeCat === 'ALL' || item.category === activeCat),
    [items, activeCat],
  );

  return (
    <>
      <nav aria-label={isHi ? 'समाचार श्रेणी फ़िल्टर' : 'Filter by update category'} className="flex flex-wrap items-center gap-2">
        {categories.map((cat) => {
          const meta = CATEGORY_META[cat] ?? CATEGORY_META.UPDATE;
          const count = cat === 'ALL' ? items.length : items.filter((i) => i.category === cat).length;
          const selected = activeCat === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCat(cat)}
              className={cx(
                'cursor-pointer border px-3.5 py-1.5 text-caption-1-semibold transition-all',
                selected
                  ? 'border-portal-active bg-portal-active text-portal-navy-foreground'
                  : 'border-border-button-default bg-background-primary-default text-text-secondary hover:border-portal-active hover:bg-background-secondary-default hover:text-text-primary',
              )}
            >
              {isHi ? meta.hi : meta.en} ({count})
            </button>
          );
        })}
      </nav>

      <div className="overflow-hidden border border-border-button-default bg-portal-surface-tint">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-portal-panel-header px-5 py-3 text-portal-panel-header-text">
          <div className="flex items-center gap-2">
            <RiNotification3Line className="size-4.5 shrink-0" aria-hidden="true" />
            <h2 className="text-body-medium font-semibold">
              {isHi ? 'नवीनतम परिपत्र एवं सूचना पट्ट' : 'Circulars, Notices & District Bulletin'}
            </h2>
          </div>
          <span className="text-caption-1-medium opacity-90 tabular-nums">
            {filtered.length} {isHi ? 'सूचनाएँ' : filtered.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        <div className="p-4 sm:p-5">
          {filtered.length === 0 ? (
            <EmptyStateCard
              title={isHi ? 'इस श्रेणी में कोई सूचना उपलब्ध नहीं है' : 'No updates in this category'}
              description={
                isHi
                  ? 'ज़िला CSR प्रकोष्ठ द्वारा जारी नई सूचनाएँ यहाँ दिखाई देंगी।'
                  : 'New circulars and announcements published by the District CSR Cell will appear here.'
              }
            />
          ) : (
            <ul className="flex flex-col gap-3">
              {filtered.map((item) => {
                const title = isHi && item.titleHi ? item.titleHi : item.title;
                const summary = isHi && item.summaryHi ? item.summaryHi : item.summary;
                const catMeta = CATEGORY_META[item.category] ?? CATEGORY_META.UPDATE;
                const isExternal = Boolean(item.linkUrl && /^https?:\/\//i.test(item.linkUrl));
                const isInternal = Boolean(item.linkUrl && item.linkUrl.startsWith('/'));

                return (
                  <li key={item.id}>
                    <article className="flex flex-col gap-2.5 border border-border-button-default bg-background-primary-default p-5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-portal-active hover:shadow-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <ToneChip tone={catMeta.tone} label={isHi ? catMeta.hi : catMeta.en} />
                          {item.isPinned ? <ToneChip tone="warning" label={isHi ? 'प्रमुख' : 'Pinned'} /> : null}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-caption-1-regular text-text-tertiary">
                          {item.referenceCode ? <span className="font-mono">{item.referenceCode}</span> : null}
                          <span className="inline-flex items-center gap-1">
                            <RiCalendarLine className="size-3.5" aria-hidden="true" />
                            <span>{formatDate(item.publishedDate)}</span>
                          </span>
                        </div>
                      </div>

                      <h3 className="text-title-3-semibold text-text-primary">{title}</h3>
                      <p className="text-body-2-regular text-text-secondary">{summary}</p>

                      {item.linkUrl && (isExternal || isInternal) ? (
                        <div className="pt-1">
                          {isExternal ? (
                            <a
                              href={item.linkUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-caption-1-semibold text-portal-active hover:underline"
                            >
                              <span>{isHi ? 'दस्तावेज़ खोलें' : 'Open Notice'}</span>
                              <RiExternalLinkLine className="size-3.5" aria-hidden="true" />
                            </a>
                          ) : (
                            <Link
                              href={item.linkUrl}
                              className="inline-flex items-center gap-1.5 text-caption-1-semibold text-portal-active hover:underline"
                            >
                              <span>{isHi ? 'विवरण देखें' : 'View Details'}</span>
                              <RiArrowRightUpLine className="size-3.5" aria-hidden="true" />
                            </Link>
                          )}
                        </div>
                      ) : null}
                    </article>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
