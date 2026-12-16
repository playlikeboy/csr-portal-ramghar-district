import type {Metadata} from 'next';
import Link from 'next/link';
import {RiAwardLine, RiBuilding2Line, RiFileTextLine, RiMapPinLine} from '@remixicon/react';
import {Band} from '@/components/public/blocks';
import {EmptyStateCard, PageHeader, ToneChip} from '@/components/ui/common';
import {getLocale, getT} from '@/lib/i18n/server';
import {buildPageMetadata} from '@/lib/seo';
import {getPublicAwards} from '@/server/services/portal-content';
import {cx} from '@/utils/cx';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return buildPageMetadata({
    path: '/awards',
    title: locale === 'hi' ? 'ज़िला CSR पुरस्कार' : 'District CSR Awards',
    description:
      locale === 'hi'
        ? 'रामगढ़ ज़िले में उत्कृष्ट CSR योगदान और सामुदायिक प्रभाव के लिए सम्मान।'
        : 'Recognition for exemplary CSR contributions and measurable community outcomes in Ramgarh.',
    locale,
  });
}

export default async function AwardsPage({
  searchParams,
}: {
  searchParams?: Promise<{year?: string; category?: string}>;
}) {
  const [awards, t, locale, params] = await Promise.all([
    getPublicAwards(),
    getT(),
    getLocale(),
    searchParams ?? Promise.resolve<{year?: string; category?: string}>({}),
  ]);

  const isHi = locale === 'hi';
  const activeYear = params.year?.trim() || 'ALL';
  const years = Array.from(new Set(awards.map((a) => a.awardYear))).sort((a, b) => b.localeCompare(a));

  const filtered = awards.filter((a) => activeYear === 'ALL' || a.awardYear === activeYear);

  return (
    <Band>
      <PageHeader
        title={isHi ? 'ज़िला CSR पुरस्कार' : 'District CSR Awards'}
        description={
          isHi
            ? 'रामगढ़ में अनुकरणीय CSR पहलों, साझेदारों और जमीनी प्रभाव की सराहना।'
            : 'Honouring exemplary CSR partners, implementing agencies, and high-impact initiatives in Ramgarh.'
        }
        breadcrumbs={[{label: t.common.home, href: '/'}, {label: isHi ? 'ज़िला CSR पुरस्कार' : 'District CSR Awards'}]}
      />

      {years.length > 0 ? (
        <nav aria-label={isHi ? 'पुरस्कार वर्ष फ़िल्टर' : 'Filter by award year'} className="flex flex-wrap items-center gap-2">
          <Link
            href="/awards"
            className={cx(
              'rounded-full border px-3.5 py-1.5 text-caption-1-semibold transition-colors',
              activeYear === 'ALL'
                ? 'border-portal-active bg-portal-active text-portal-navy-foreground'
                : 'border-border-button-default bg-background-primary-default text-text-secondary hover:bg-background-secondary-default',
            )}
          >
            {isHi ? 'सभी वर्ष' : 'All Years'} ({awards.length})
          </Link>
          {years.map((y) => {
            const count = awards.filter((a) => a.awardYear === y).length;
            const selected = activeYear === y;
            return (
              <Link
                key={y}
                href={`/awards?year=${encodeURIComponent(y)}`}
                className={cx(
                  'rounded-full border px-3.5 py-1.5 text-caption-1-semibold transition-colors',
                  selected
                    ? 'border-portal-active bg-portal-active text-portal-navy-foreground'
                    : 'border-border-button-default bg-background-primary-default text-text-secondary hover:bg-background-secondary-default',
                )}
              >
                FY {y} ({count})
              </Link>
            );
          })}
        </nav>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-border-button-default bg-portal-surface-tint">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-portal-panel-header px-5 py-3 text-portal-panel-header-text">
          <div className="flex items-center gap-2">
            <RiAwardLine className="size-4.5 shrink-0" aria-hidden="true" />
            <h2 className="text-body-medium font-semibold">
              {isHi ? 'पुरस्कार सूची एवं प्रशस्ति पत्र' : 'Award Citations & Recipients'}
            </h2>
          </div>
          <span className="text-caption-1-medium opacity-90">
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
              {filtered.map((item) => {
                const title = isHi && item.titleHi ? item.titleHi : item.title;
                const summary = isHi && item.summaryHi ? item.summaryHi : item.summary;
                return (
                  <li key={item.id}>
                    <article className="flex h-full flex-col gap-3 rounded-2xl border border-border-button-default bg-background-primary-default p-5 shadow-2xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <ToneChip tone="info" label={`FY ${item.awardYear}`} />
                          <ToneChip tone="accent" label={item.category} />
                          {item.isDemo ? <ToneChip tone="warning" label="DEMO" /> : null}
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
        </div>
      </div>
    </Band>
  );
}
