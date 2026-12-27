'use client';

import {useMemo, useState} from 'react';
import {useSearchParams} from 'next/navigation';
import {RiAwardLine, RiBuilding2Line, RiFileTextLine, RiMapPinLine} from '@remixicon/react';
import {EmptyStateCard, ToneChip} from '@/components/ui/common';
import {ListPagination, usePagedList} from '@/components/ui/list-pagination';
import {useLocale} from '@/lib/i18n/client';
import {cx} from '@/utils/cx';

export interface PublicAwardRow {
  id: string;
  title: string;
  titleHi: string | null;
  awardYear: string;
  category: string;
  recipientName: string;
  projectTitle: string | null;
  blockName: string | null;
  summary: string;
  summaryHi: string | null;
  citationRef: string | null;
}

export function AwardsBoard({awards}: {awards: PublicAwardRow[]}) {
  const locale = useLocale();
  const isHi = locale === 'hi';
  const sp = useSearchParams();
  const initialYear = sp.get('year')?.trim() || 'ALL';
  const [activeYear, setActiveYear] = useState<string>(initialYear);

  const years = useMemo(
    () => Array.from(new Set(awards.map((a) => a.awardYear))).sort((a, b) => b.localeCompare(a)),
    [awards],
  );

  const filtered = useMemo(
    () => awards.filter((a) => activeYear === 'ALL' || a.awardYear === activeYear),
    [awards, activeYear],
  );
  const paged = usePagedList(filtered, 8);

  return (
    <>
      {years.length > 0 ? (
        <nav aria-label={isHi ? 'पुरस्कार वर्ष फ़िल्टर' : 'Filter by award year'} className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveYear('ALL')}
            className={cx(
              'cursor-pointer border px-3.5 py-1.5 text-caption-1-semibold transition-all',
              activeYear === 'ALL'
                ? 'border-portal-active bg-portal-active text-portal-navy-foreground'
                : 'border-border-button-default bg-background-primary-default text-text-secondary hover:border-portal-active hover:bg-background-secondary-default hover:text-text-primary',
            )}
          >
            {isHi ? 'सभी वर्ष' : 'All Years'} ({awards.length})
          </button>
          {years.map((y) => {
            const count = awards.filter((a) => a.awardYear === y).length;
            const selected = activeYear === y;
            return (
              <button
                key={y}
                type="button"
                onClick={() => setActiveYear(y)}
                className={cx(
                  'cursor-pointer border px-3.5 py-1.5 text-caption-1-semibold transition-all',
                  selected
                    ? 'border-portal-active bg-portal-active text-portal-navy-foreground'
                    : 'border-border-button-default bg-background-primary-default text-text-secondary hover:border-portal-active hover:bg-background-secondary-default hover:text-text-primary',
                )}
              >
                FY {y} ({count})
              </button>
            );
          })}
        </nav>
      ) : null}

      <div className="overflow-hidden border border-border-button-default bg-portal-surface-tint">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-portal-panel-header px-5 py-3 text-portal-panel-header-text">
          <div className="flex items-center gap-2">
            <RiAwardLine className="size-4.5 shrink-0" aria-hidden="true" />
            <h2 className="text-body-medium font-semibold">
              {isHi ? 'पुरस्कार सूची एवं प्रशस्ति पत्र' : 'Award Citations & Recipients'}
            </h2>
          </div>
          <span className="text-caption-1-medium opacity-90 tabular-nums">
            {filtered.length} {isHi ? 'प्रविष्टियाँ' : filtered.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        <div className="p-4 sm:p-5">
          {filtered.length === 0 ? (
            <EmptyStateCard
              title={isHi ? 'कोई पुरस्कार प्रविष्टि उपलब्ध नहीं है' : 'No award entries published'}
              description={
                isHi
                  ? 'ज़िला CSR प्रकोष्ठ द्वारा प्रकाशित पुरस्कार यहाँ दिखाई देंगे।'
                  : 'Awards published by the District CSR Cell will appear here.'
              }
            />
          ) : (
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {paged.items.map((item) => {
                const title = isHi && item.titleHi ? item.titleHi : item.title;
                const summary = isHi && item.summaryHi ? item.summaryHi : item.summary;
                return (
                  <li key={item.id}>
                    <article className="flex h-full flex-col gap-3 border border-border-button-default bg-background-primary-default p-5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-portal-active hover:shadow-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <ToneChip tone="info" label={`FY ${item.awardYear}`} />
                          <ToneChip tone="accent" label={item.category} />
                        </div>
                        {item.citationRef ? (
                          <span className="font-mono text-caption-1-regular text-text-tertiary">{item.citationRef}</span>
                        ) : null}
                      </div>

                      <h3 className="text-title-3-semibold text-text-primary">{title}</h3>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-caption-1-medium text-text-secondary">
                        <span className="inline-flex items-center gap-1.5">
                          <RiBuilding2Line className="size-3.5 text-portal-active" aria-hidden="true" />
                          <span>{item.recipientName}</span>
                        </span>
                        {item.blockName ? (
                          <span className="inline-flex items-center gap-1.5">
                            <RiMapPinLine className="size-3.5 text-foreground-icon-tertiary" aria-hidden="true" />
                            <span>{item.blockName}</span>
                          </span>
                        ) : null}
                      </div>

                      <p className="flex-1 text-body-2-regular text-text-secondary">{summary}</p>

                      {item.projectTitle ? (
                        <div className="mt-auto flex items-center gap-1.5 border-t border-separator-border pt-3 text-caption-1-regular text-text-tertiary">
                          <RiFileTextLine className="size-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">{item.projectTitle}</span>
                        </div>
                      ) : null}
                    </article>
                  </li>
                );
              })}
            </ul>
          )}
          {filtered.length > 0 ? (
            <ListPagination
              page={paged.page}
              totalPages={paged.totalPages}
              total={paged.total}
              pageSize={paged.pageSize}
              onChange={paged.setPage}
              isHi={isHi}
            />
          ) : null}
        </div>
      </div>
    </>
  );
}
