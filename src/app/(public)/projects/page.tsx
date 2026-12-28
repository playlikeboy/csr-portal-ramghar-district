import type {Metadata} from 'next';
import Link from 'next/link';
import {ButtonLink} from '@/components/base/buttons/button';
import {parsePublicFilters, searchPublicProjects, PAGE_SIZE, getBlocks, filtersToParams, FUNDING_STATUS, SCHEDULE_STATUS} from '@/server/services/public';
import {READINESS_LABEL, formatDate, formatINRCompact, formatNumber} from '@/lib/format';
import {Band, ProjectCards, SectorBadge} from '@/components/public/blocks';
import {NothingYet} from '@/components/public/nothing-yet';
import {SectorToggles} from '@/components/public/sector-toggles';
import {ProjectFilters} from '@/components/public/project-filters';
import {facetDefs, filterState, withMapMeta, localizePoints, localizedSorts, MORE_FACETS} from './facets';
import {UrlPagination} from '@/components/public/url-pagination';
import {fmt, getT} from '@/lib/i18n/server';
import {EmptyStateCard, PageHeader, PortalPanel, ProjectStatusBadge} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {DistrictMap} from '@/components/map/district-map';
import {toMapPoints} from '@/components/map/map-points';
import {publicPageMetadata} from '@/lib/seo-server';
import {JsonLd} from '@/components/seo/json-ld';
import {getPublicDataUpdatedAt} from '@/server/services/seo';
import {breadcrumbJsonLd, projectListJsonLd} from '@/lib/seo';
import {coverSrc, Illustration, PageDecor} from '@/components/illustrations';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('projects', '/projects');
}
export const revalidate = 300;

export default async function ProjectsPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const sp = await searchParams;
  const f = parsePublicFilters(sp);
  const [res, blocks, t, updatedAt] = await Promise.all([
    searchPublicProjects(f),
    f.view === 'map' ? getBlocks() : Promise.resolve([]),
    getT(),
    getPublicDataUpdatedAt().catch(() => null),
  ]);
  const c = t.explore.projects;
  const hasProjects = res.totalAll > 0;

  /** Adds the sector to the current filters, or takes it off when it is already on. */
  const sectorHref = (sector: string) => {
    const params = filtersToParams(f, ['page', 'sector']);
    const next = f.sector.some((s) => s === sector) ? f.sector.filter((s) => s !== sector) : [...f.sector, sector];
    if (next.length > 0) params.set('sector', next.join(','));
    const qs = params.toString();
    return qs ? `/projects?${qs}` : '/projects';
  };

  const facets = facetDefs(t, res.facets, ['sector', 'block', 'panchayat', 'village', 'status', 'funding'], MORE_FACETS.filter((k) => k !== 'funding'));
  const csvParams = new URLSearchParams(
    Object.entries(sp).flatMap(([k, v]) => (v === undefined || k === 'page' || k === 'view' ? [] : [[k === 'dept' ? 'department' : k, Array.isArray(v) ? v.join(',') : v]])),
  ).toString();

  return (
    <Band>
      <JsonLd data={[breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: c.crumb}]), projectListJsonLd(t.seo.projectListName, res.items)]} />
      <div className="relative overflow-hidden">
        <PageDecor corners={false} className="opacity-80" />
        <div className="relative flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <PageHeader
            title={c.title}
            description={c.description}
            breadcrumbs={[{label: t.common.home, href: '/'}, {label: c.crumb}]}
            className="min-w-0 flex-1"
            actions={
              res.total > 0 ? (
                <ButtonLink href={`/api/reports/public?report=portfolio&format=csv&${csvParams}`} variant="secondary" size="small">
                  {c.download}
                </ButtonLink>
              ) : undefined
            }
          />
          <Illustration
            src="/illustrations/scenes/projects-sites.svg"
            alt=""
            aria-hidden
            width={240}
            height={150}
            className="mx-auto hidden h-24 w-auto object-contain lg:block"
          />
        </div>
      </div>

      {hasProjects ? (
        <>
          <SectorToggles
            label={c.colSector}
            options={res.facets.sector.map((o) => ({
              sector: o.value,
              label: t.tax.sectors[o.value as keyof typeof t.tax.sectors]?.label ?? o.label,
              count: o.count,
              isSelected: f.sector.some((s) => s === o.value),
              href: sectorHref(o.value),
            }))}
          />

          <ProjectFilters facets={facets} state={filterState(f)} sorts={localizedSorts(t)} total={res.total} totalAll={res.totalAll} />

          <div className="flex flex-wrap items-center justify-between gap-4 border border-border-button-default bg-portal-surface-tint px-4 py-3 text-body-2-regular text-text-secondary">
            <div className="flex flex-wrap items-center gap-4">
              <span>
                {c.totalsCost} <strong className="font-mono font-semibold text-portal-kpi-accent">{formatINRCompact(res.totals.estimated)}</strong> {c.totalsPeople}{' '}
                <strong className="font-mono font-semibold text-text-primary">{formatNumber(res.totals.beneficiaries)}</strong>
              </span>
              <Link href={`/impact?${filtersToParams(f, ['page', 'view', 'sort']).toString()}`} className="font-semibold text-portal-active hover:underline">
                {c.analytics}
              </Link>
            </div>
            {updatedAt ? <span className="text-caption-1-regular text-text-tertiary">{fmt(t.seo.dataUpdated, {date: formatDate(updatedAt)})}</span> : null}
          </div>
        </>
      ) : null}

      {!hasProjects ? (
        <NothingYet kind="projects" t={t} />
      ) : res.total === 0 ? (
          <EmptyStateCard
            title={c.emptyTitle}
            description={c.emptyText}
            className="w-full"
            illustration="growth"
            action={
              <ButtonLink href="/projects" variant="primary" size="small">
                {c.clear}
              </ButtonLink>
            }
          />
      ) : f.view === 'map' ? (
        <PortalPanel title={c.title} subtitle={`${res.allMatching.length} / ${res.totalAll}`}>
          <DistrictMap
            points={localizePoints(toMapPoints(withMapMeta(res.allMatching, t)), t)}
            blocks={blocks.map((b) => ({name: b.name, nameHi: b.nameHi, lat: b.lat, lng: b.lng, count: res.allMatching.filter((p) => p.blockName === b.name).length}))}
          />
        </PortalPanel>
      ) : f.view === 'list' ? (
        <SimpleTable headers={[c.colProject, c.colSector, c.colLocation, c.colStage, c.colFunding, c.colWork, c.colCost, c.colPeople]}>
          {res.items.map((p) => (
            <SimpleRow key={p.id}>
              <SimpleCell>
                <div className="flex items-start gap-3">
                  {p.coverImageUrl ? (
                    <Link href={`/projects/${p.slug}`} className="hidden h-10 w-14 shrink-0 overflow-hidden border border-separator-border bg-background-secondary-default sm:block">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={coverSrc(p.coverImageUrl)} alt={p.title} loading="lazy" className="size-full object-cover" />
                    </Link>
                  ) : null}
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <Link href={`/projects/${p.slug}`} className="font-medium text-accent-600 hover:underline">
                      {p.title}
                    </Link>
                    <div className="flex flex-wrap items-center gap-1.5 text-caption-1-regular text-text-tertiary">
                      <span>
                        {p.referenceNumber} · {p.departmentName}
                      </span>
                    </div>
                  </div>
                </div>
              </SimpleCell>
              <SimpleCell>
                <SectorBadge sector={p.sector} t={t} />
              </SimpleCell>
              <SimpleCell>
                <div className="flex flex-col">
                  <Link href={`/projects?block=${encodeURIComponent(p.blockName)}`} className="hover:underline">
                    {p.blockName}
                  </Link>
                  {p.panchayat ? (
                    <Link href={`/projects?block=${encodeURIComponent(p.blockName)}&panchayat=${encodeURIComponent(p.panchayat)}`} className="text-caption-1-regular text-text-tertiary hover:underline">
                      {p.panchayat}
                    </Link>
                  ) : null}
                </div>
              </SimpleCell>
              <SimpleCell>
                <ProjectStatusBadge status={p.status} label={t.tax.status[p.status]} />
              </SimpleCell>
              <SimpleCell>
                <div className="flex flex-col">
                  <span>{p.funding.map((x) => t.tax.funding[x] ?? FUNDING_STATUS[x].label).join(' · ')}</span>
                  <span className="text-caption-1-regular text-text-tertiary">
                    {(t.tax.readiness as Record<string, string>)[p.readinessStatus] ?? READINESS_LABEL[p.readinessStatus] ?? p.readinessStatus}
                  </span>
                </div>
              </SimpleCell>
              <SimpleCell>
                <div className="flex flex-col">
                  <span className="font-mono tabular-nums">{p.progressPct === null ? '—' : `${p.progressPct}%`}</span>
                  <span className="text-caption-1-regular text-text-tertiary">{t.tax.schedule[p.schedule] ?? SCHEDULE_STATUS[p.schedule].label}</span>
                </div>
              </SimpleCell>
              <SimpleCell align="end">
                <span className="font-mono font-medium tabular-nums">{formatINRCompact(p.estimatedBudget)}</span>
              </SimpleCell>
              <SimpleCell align="end">
                <span className="font-mono tabular-nums">{formatNumber(p.targetBeneficiaries)}</span>
              </SimpleCell>
            </SimpleRow>
          ))}
        </SimpleTable>
      ) : (
        <ProjectCards projects={res.items} t={t} />
      )}
      {hasProjects && f.view !== 'map' ? <UrlPagination page={res.page} totalPages={res.totalPages} totalItems={res.total} pageSize={PAGE_SIZE} /> : null}
    </Band>
  );
}
