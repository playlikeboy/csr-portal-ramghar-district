'use client';

import Link from 'next/link';
import {RiExternalLinkLine} from '@remixicon/react';
import {SectorBadge} from '@/components/public/blocks';
import {DemoTag, EmptyStateCard, PortalPanel} from '@/components/ui/common';
import {ListPagination, usePagedList} from '@/components/ui/list-pagination';
import {SECTOR_META, formatDate} from '@/lib/format';
import {fmt} from '@/lib/i18n/config';
import {useLocale, useT} from '@/lib/i18n/client';
import type {Sector} from '@/server/db/schema';
import type {ScrapedPartnerLogo} from '@/lib/partner-logos';

export interface PartnerCard {
  id: string;
  name: string;
  kind: string;
  organizationType: string;
  verifiedAt: string | null;
  experienceSummary: string | null;
  sectors: string[];
  website: string | null;
  isDemo: boolean;
  logoSrc: string;
  projects: Array<{id: string; slug: string; title: string}>;
}

export interface PartnerGroup {
  title: string;
  kind: string;
  items: PartnerCard[];
}

const PAGE_SIZE = 9;
const LOGO_PAGE_SIZE = 8;

function PartnerGrid({
  items,
  copy,
  typeLabel,
}: {
  items: PartnerCard[];
  copy: {
    verifiedOn: string;
    projectsCount: string;
    allProjects: string;
    noPartnerships: string;
    website: string;
  };
  typeLabel: Record<string, string>;
}) {
  const locale = useLocale();
  const t = useT();
  const isHi = locale === 'hi';
  const paged = usePagedList(items, PAGE_SIZE);
  return (
    <>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {paged.items.map((o) => (
          <article
            key={o.id}
            className="flex h-full flex-col gap-3 border border-border-button-default bg-background-primary-default p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-portal-active hover:shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex h-11 w-14 shrink-0 items-center justify-center border border-separator-border bg-portal-logo-surface p-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={o.logoSrc} alt={o.name} className="max-h-8 max-w-full object-contain" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-headline-medium text-text-primary">{o.name}</h3>
                  <p className="text-caption-1-regular text-text-tertiary">
                    {typeLabel[o.organizationType] ?? o.organizationType}
                    {o.verifiedAt ? ` · ${fmt(copy.verifiedOn, {date: formatDate(o.verifiedAt)})}` : ''}
                  </p>
                </div>
              </div>
              <DemoTag isDemo={o.isDemo} compact />
            </div>
            {o.experienceSummary ? <p className="text-body-2-regular text-text-secondary">{o.experienceSummary}</p> : null}
            {o.sectors.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {o.sectors.map((s) => (SECTOR_META[s as Sector] ? <SectorBadge key={s} sector={s as Sector} t={t} /> : null))}
              </div>
            ) : null}
            {o.projects.length > 0 ? (
              <div className="flex flex-col gap-1 border-t border-separator-border pt-3">
                <span className="text-caption-1-semibold text-text-secondary">{fmt(copy.projectsCount, {n: o.projects.length})}</span>
                {o.projects.slice(0, 4).map((p) => (
                  <Link key={p.id} href={`/projects/${p.slug}`} className="text-body-2-medium text-portal-active hover:underline">
                    {p.title}
                  </Link>
                ))}
                {o.projects.length > 4 ? (
                  <Link href={`/projects?org=${o.id}`} className="text-caption-1-medium text-text-secondary hover:underline">
                    {fmt(copy.allProjects, {n: o.projects.length})}
                  </Link>
                ) : null}
              </div>
            ) : (
              <p className="text-caption-1-regular text-text-tertiary">{copy.noPartnerships}</p>
            )}
            {o.website ? (
              <a
                href={o.website}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-auto inline-flex items-center gap-1 text-body-2-medium text-portal-active hover:underline"
              >
                <span>{copy.website}</span>
                <RiExternalLinkLine className="size-3.5" aria-hidden />
              </a>
            ) : null}
          </article>
        ))}
      </div>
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

export function PartnersDirectory({
  groups,
  logos,
  copy,
  typeLabel,
  emptyTitle,
  emptyText,
}: {
  groups: PartnerGroup[];
  logos: ScrapedPartnerLogo[];
  copy: {
    verifiedOn: string;
    projectsCount: string;
    allProjects: string;
    noPartnerships: string;
    website: string;
    logosTitle: string;
    logosSubtitle: string;
  };
  typeLabel: Record<string, string>;
  emptyTitle: string;
  emptyText: string;
}) {
  const locale = useLocale();
  const isHi = locale === 'hi';
  const pagedLogos = usePagedList(logos, LOGO_PAGE_SIZE);

  return (
    <>
      {groups.map((g) => (
        <PortalPanel
          key={g.kind}
          tinted
          title={g.title}
          subtitle={`${g.items.length} ${g.items.length === 1 ? 'organization' : 'organizations'}`}
        >
          {g.items.length === 0 ? (
            <EmptyStateCard title={fmt(emptyTitle, {group: g.title.toLowerCase()})} description={emptyText} />
          ) : (
            <PartnerGrid items={g.items} copy={copy} typeLabel={typeLabel} />
          )}
        </PortalPanel>
      ))}

      <PortalPanel title={copy.logosTitle} subtitle={copy.logosSubtitle}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {pagedLogos.items.map((item) => {
            const card = (
              <div className="flex h-full items-center gap-3 border border-border-button-default bg-background-secondary-default p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-portal-active hover:shadow-xs">
                <div className="flex h-11 w-14 shrink-0 items-center justify-center border border-separator-border bg-portal-logo-surface p-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.logoSrc} alt={item.name} className="max-h-8 max-w-full object-contain" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-body-2-semibold text-text-primary">{item.name}</div>
                  <div className="truncate text-caption-1-regular text-text-tertiary">
                    {isHi ? item.subtitleHi : item.subtitleEn}
                  </div>
                </div>
              </div>
            );
            return item.external ? (
              <a key={item.id} href={item.href} target="_blank" rel="noopener noreferrer">
                {card}
              </a>
            ) : (
              <Link key={item.id} href={item.href}>
                {card}
              </Link>
            );
          })}
        </div>
        <ListPagination
          page={pagedLogos.page}
          totalPages={pagedLogos.totalPages}
          total={pagedLogos.total}
          pageSize={pagedLogos.pageSize}
          onChange={pagedLogos.setPage}
          isHi={isHi}
        />
      </PortalPanel>
    </>
  );
}
