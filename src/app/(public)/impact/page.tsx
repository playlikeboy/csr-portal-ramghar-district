import type {Metadata} from 'next';
import Link from 'next/link';
import {ButtonLink} from '@/components/base/buttons/button';
import {ProgressBar} from '@/components/ui/progress';
import {parsePublicFilters, searchPublicProjects, getImpactAnalytics, filtersToParams} from '@/server/services/public';
import {formatINR, formatINRCompact, formatNumber, formatDate} from '@/lib/format';
import {STATUS_META} from '@/server/workflow';
import {Band, SectorBadge} from '@/components/public/blocks';
import {NothingYet} from '@/components/public/nothing-yet';
import {Illustration, PageDecor} from '@/components/illustrations';
import {SectorBadge as IllustrationSectorBadge} from '@/components/illustrations/sector-badge';
import {EmptyStateCard, KpiTile, PageHeader, PortalPanel, ProjectStatusBadge, SurfaceCard} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {PagedTable} from '@/components/ui/list-pagination';
import {ProjectFilters} from '@/components/public/project-filters';
import {facetDefs, filterState, localizedSorts, MORE_FACETS} from '../projects/facets';
import {HBarChart} from '@/components/public/charts';
import {FinanceTrailInfographic} from '@/components/public/infographics';
import {getLocale} from '@/lib/i18n/server';
import {SECTOR_COLOR_VAR} from '@/components/map/colors';
import {ShareButton} from '@/components/public/share-button';
import {UrlPagination} from '@/components/public/url-pagination';
import {paginateItems, parsePage} from '@/lib/paginate';
import {fmt, getT} from '@/lib/i18n/server';
import {publicPageMetadata} from '@/lib/seo-server';
import {JsonLd} from '@/components/seo/json-ld';
import {breadcrumbJsonLd} from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('impact', '/impact');
}
export const revalidate = 300;

export default async function ImpactPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const sp = await searchParams;
  const f = parsePublicFilters(sp);
  const [a, res, t, locale] = await Promise.all([getImpactAnalytics(f), searchPublicProjects(f), getT(), getLocale()]);
  const indicatorPage = paginateItems(a.indicators, parsePage(sp.indPage), 20);
  const projectPage = paginateItems(a.projects, parsePage(sp.page), 20);
  const c = t.explore.impact;
  const hasProjects = res.totalAll > 0;
  const tx = t.tax;

  const facets = facetDefs(t, res.facets, ['sector', 'block', 'panchayat', 'village', 'status', 'funding'], MORE_FACETS.filter((k) => k !== 'funding'));

  const crumbs: Array<{label: string; href?: string}> = [{label: t.common.home, href: '/'}, {label: c.crumb, href: a.level === 'district' ? undefined : '/impact'}];
  if (a.level !== 'district' && f.block[0]) crumbs.push({label: fmt(tx.blockSuffix, {name: f.block[0]}), href: a.level === 'panchayat' ? `/impact?block=${encodeURIComponent(f.block[0])}` : undefined});
  if (a.level === 'panchayat') crumbs.push({label: fmt(tx.panchayatSuffix, {name: f.panchayat[0]})});
  const geoTitle = a.level === 'district' ? c.geoByBlock : a.level === 'block' ? c.geoByPanchayat : c.geoByVillage;
  const geoHint = a.level === 'panchayat' ? c.geoHintVillage : a.level === 'district' ? c.geoHintBlock : c.geoHintPanchayat;
  const sectorQs = (s: string) => {
    const p = filtersToParams(f, ['sector', 'page', 'view']);
    p.set('sector', s);
    return p.toString();
  };
  const withQs = (extra: Record<string, string>, omit: string[] = []) => {
    const p = filtersToParams(f, ['page', 'view', ...omit]);
    for (const [k, v] of Object.entries(extra)) p.set(k, v);
    return p.toString();
  };
  const sm = a.summary;
  // The five money steps are in the row above these. Only figures that row does not already show get a tile.
  const extraMoney = (['approved', 'other'] as const).filter((k) => a.finance[k] > 0 && a.finance[k] !== a.finance.estimated);
  const SUMMARY_COLS = [
    {key: 'commit', label: c.sum.commit},
    {key: 'released', label: c.sum.released},
    {key: 'reported', label: c.sum.reported},
    {key: 'verified', label: c.sum.verified},
  ] as const;

  return (
    <Band>
      <JsonLd data={breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: c.crumb}])} />
      <div className="relative overflow-hidden">
        <PageDecor corners={false} className="opacity-80" />
        <div className="relative flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <PageHeader
            title={a.level === 'district' ? c.titleDistrict : a.level === 'block' ? fmt(c.titleBlock, {name: f.block[0]}) : fmt(c.titlePanchayat, {name: f.panchayat[0]})}
            description={c.description}
            breadcrumbs={crumbs}
            className="min-w-0 flex-1"
            actions={
              <div className="flex flex-wrap gap-2">
                <ShareButton label={t.explore.share.shareView} />
                <ButtonLink href="/reports" variant="secondary" size="small">
                  {c.reports}
                </ButtonLink>
              </div>
            }
          />
          <Illustration
            src="/illustrations/scenes/impact-outcomes.svg"
            alt=""
            aria-hidden
            width={240}
            height={158}
            className="mx-auto hidden h-24 w-auto object-contain lg:block"
          />
        </div>
      </div>

      {hasProjects ? (
        <>
          <ProjectFilters facets={facets} state={filterState(f, 'grid')} sorts={localizedSorts(t)} total={res.total} totalAll={res.totalAll} showView={false} />

          <div role="group" className="flex flex-wrap items-center gap-2" aria-label={c.bySector}>
            {(Object.keys(tx.sectors) as Array<keyof typeof tx.sectors>).map((sector) => (
              <Link
                key={sector}
                href={`/impact?${sectorQs(sector)}`}
                className="inline-flex items-center border border-border-button-default bg-background-primary-default px-2 py-1 hover:border-portal-active"
              >
                <IllustrationSectorBadge
                  sector={sector}
                  label={tx.sectors[sector].label}
                  badgeClassName="h-7 w-10"
                  width={40}
                  height={28}
                  labelClassName="text-caption-1-medium"
                />
              </Link>
            ))}
          </div>

          <nav aria-label={c.sectionsLabel} className="flex flex-wrap gap-2">
            {[
              {href: '#impact-summary', label: c.summaryTitle},
              {href: '#impact-money', label: c.finTitle},
              {href: '#impact-geography', label: geoTitle},
              {href: '#impact-results', label: c.indicatorsTitle},
              {href: '#impact-projects', label: c.projectsTitle},
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="border border-border-button-default bg-background-primary-default px-3.5 py-1.5 text-caption-1-semibold text-text-secondary hover:border-portal-active hover:bg-portal-surface-tint hover:text-text-primary"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </>
      ) : null}

      {!hasProjects ? (
        <NothingYet kind="projects" t={t} />
      ) : a.total === 0 ? (
          <EmptyStateCard
            title={c.emptyTitle}
            description={c.emptyText}
            className="w-full"
            action={
              <ButtonLink href="/impact" variant="primary" size="small">
                {c.backToDistrict}
              </ButtonLink>
            }
          />
      ) : (
        <div className="flex flex-col gap-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiTile label={c.kpiSelection} value={formatNumber(a.total)} definition={fmt(c.kpiOf, {n: formatNumber(a.totalAll)})} />
            <KpiTile label={c.kpiPeople} value={formatNumber(a.beneficiaries)} definition={c.kpiPeopleDef} />
            <KpiTile
              label={c.kpiOngoing}
              value={formatNumber(a.byStatus.filter((s) => s.status === 'IMPLEMENTATION' || s.status === 'DELAYED').reduce((x, s) => x + s.projects, 0))}
              definition={fmt(c.kpiDelayed, {n: formatNumber(a.byStatus.find((s) => s.status === 'DELAYED')?.projects ?? 0)})}
            />
            <KpiTile
              label={c.kpiCompleted}
              value={formatNumber(a.byStatus.filter((s) => s.status === 'COMPLETED' || s.status === 'CLOSED').reduce((x, s) => x + s.projects, 0))}
              definition={c.kpiCompletedDef}
            />
          </div>

          <section id="impact-summary" className="flex flex-col gap-4">
            <div>
              <h2 className="text-title-2-semibold text-text-primary">{c.summaryTitle}</h2>
              <p className="text-body-regular text-text-secondary">{c.summaryText}</p>
            </div>
            {[
              {title: c.byYear, first: c.year, rows: sm.byYear, link: (k: string) => (k === '—' ? null : `/impact?${withQs({fy: k}, ['fy'])}`)},
              {title: c.byBlockTitle, first: c.block, rows: sm.byBlock, link: (k: string) => `/impact?${withQs({block: k}, ['block', 'panchayat', 'village'])}`},
            ].map((tb) => (
              <div key={tb.title} className="flex flex-col gap-2">
                <h3 className="text-headline-medium text-text-primary">{tb.title}</h3>
                <SimpleTable ariaLabel={tb.title} headers={[tb.first, c.approvedCol, c.doneCol, ...SUMMARY_COLS.map((col) => col.label)]}>
                  {tb.rows.map((r) => {
                    const href = tb.link(r.key);
                    return (
                      <SimpleRow key={r.key}>
                        <SimpleCell>{href ? <Link href={href} className="text-accent-600 hover:underline">{r.label}</Link> : r.label}</SimpleCell>
                        <SimpleCell><span className="font-mono tabular-nums">{r.approved}</span></SimpleCell>
                        <SimpleCell><span className="font-mono tabular-nums">{r.completed}</span></SimpleCell>
                        {SUMMARY_COLS.map((col) => (
                          <SimpleCell key={col.key}><span className="font-mono tabular-nums">{formatINRCompact(r[col.key])}</span></SimpleCell>
                        ))}
                      </SimpleRow>
                    );
                  })}
                </SimpleTable>
              </div>
            ))}
          </section>

          <section id="impact-money" className="flex flex-col gap-4">
            <div>
              <h2 className="text-title-2-semibold text-text-primary">{c.finTitle}</h2>
              <p className="text-body-regular text-text-secondary">{c.finText}</p>
            </div>
            <FinanceTrailInfographic locale={locale} finance={a.finance} />
            {extraMoney.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {extraMoney.map((k) => (
                  <KpiTile key={k} label={c.fin[k].label} value={formatINRCompact(a.finance[k])} definition={c.fin[k].def} tone="muted" />
                ))}
              </div>
            ) : null}
            {a.finance.reported > 0 ? (
              <SurfaceCard className="max-w-xl">
                <ProgressBar label={c.verifiedShare} value={Math.min(100, Math.round((a.finance.verified / a.finance.reported) * 100))} hasValueLabel />
                <p className="mt-1 text-caption-1-regular text-text-tertiary">{c.verifiedShareNote}</p>
              </SurfaceCard>
            ) : null}
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section id="impact-geography" className="flex flex-col gap-3">
              <div>
                <h2 className="text-title-2-semibold text-text-primary">{geoTitle}</h2>
                <p className="text-body-2-regular text-text-secondary">{geoHint}</p>
              </div>
              <PortalPanel title={geoTitle} subtitle={geoHint}>
                <HBarChart label={fmt(c.geoChart, {by: geoTitle.toLowerCase()})} data={a.geo.filter((g) => g.projects > 0 || a.level === 'district').map((g) => ({label: g.label, value: g.projects, href: g.href}))} />
              </PortalPanel>
              <PagedTable ariaLabel={geoTitle} headers={[a.level === 'district' ? c.block : a.level === 'block' ? c.panchayat : c.village, c.colProjects, c.colCost, c.colCommit, c.colPeople]} pageSize={20}>
                {a.geo.map((g) => (
                  <SimpleRow key={g.key}>
                    <SimpleCell>
                      <Link href={g.href} className="text-accent-600 hover:underline">{g.label}</Link>
                      {g.secondary ? <span className="text-caption-1-regular text-text-tertiary">{` ${g.secondary}`}</span> : null}
                    </SimpleCell>
                    <SimpleCell><span className="font-mono tabular-nums">{g.projects}</span></SimpleCell>
                    <SimpleCell><span className="font-mono tabular-nums">{formatINRCompact(g.estimated)}</span></SimpleCell>
                    <SimpleCell><span className="font-mono tabular-nums">{formatINRCompact(g.commitment)}</span></SimpleCell>
                    <SimpleCell><span className="font-mono tabular-nums">{formatNumber(g.beneficiaries)}</span></SimpleCell>
                  </SimpleRow>
                ))}
              </PagedTable>
            </section>

            <section className="flex flex-col gap-3">
              <div>
                <h2 className="text-title-2-semibold text-text-primary">{c.bySector}</h2>
                <p className="text-body-2-regular text-text-secondary">{c.bySectorHint}</p>
              </div>
              <PortalPanel title={c.bySector} subtitle={c.bySectorHint}>
                <HBarChart
                  kind="inr"
                  label={c.bySectorChart}
                  series={[c.seriesCost, c.seriesCommit]}
                  data={a.bySector.map((s) => ({label: tx.sectors[s.sector].label, value: s.estimated, value2: s.commitment, color: SECTOR_COLOR_VAR[s.sector], href: `/impact?${sectorQs(s.sector)}`}))}
                />
              </PortalPanel>
              <SimpleTable ariaLabel={c.bySector} headers={[c.colSector, c.colProjects, c.colCost, c.colVerified]}>
                {a.bySector.map((s) => (
                  <SimpleRow key={s.sector}>
                    <SimpleCell>
                      <Link href={`/impact?${sectorQs(s.sector)}`} className="text-accent-600 hover:underline">
                        <IllustrationSectorBadge
                          sector={s.sector}
                          label={tx.sectors[s.sector].label}
                          badgeClassName="h-7 w-10"
                          width={40}
                          height={28}
                          labelClassName="text-accent-600"
                        />
                      </Link>
                    </SimpleCell>
                    <SimpleCell><span className="font-mono tabular-nums">{s.projects}</span></SimpleCell>
                    <SimpleCell><span className="font-mono tabular-nums">{formatINRCompact(s.estimated)}</span></SimpleCell>
                    <SimpleCell><span className="font-mono tabular-nums">{formatINRCompact(s.verified)}</span></SimpleCell>
                  </SimpleRow>
                ))}
              </SimpleTable>
            </section>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <PortalPanel id="impact-stages" title={c.byStage}>
              <HBarChart
                label={c.byStageChart}
                data={a.byStatus.filter((s) => s.projects > 0).map((s) => ({label: tx.status[s.status] ?? STATUS_META[s.status].label, value: s.projects, href: `/projects?${withQs({status: s.status}, ['status'])}`}))}
              />
              <p className="mt-2 text-caption-1-regular text-text-tertiary">{c.byStageHint}</p>
            </PortalPanel>

            <PortalPanel title={c.byDept}>
              <HBarChart label={c.byDeptChart} data={a.byDepartment.map((d) => ({label: d.name, value: d.projects, href: `/impact?${withQs({dept: d.id}, ['dept'])}`}))} />
            </PortalPanel>
          </div>

          <section id="impact-results" className="flex flex-col gap-3">
            <div>
              <h2 className="text-title-2-semibold text-text-primary">{c.indicatorsTitle}</h2>
              <p className="text-body-regular text-text-secondary">{c.indicatorsText}</p>
            </div>
            {a.indicators.length === 0 ? (
              <p className="text-body-regular text-text-secondary">{c.noIndicators}</p>
            ) : (
              <SimpleTable ariaLabel={c.indicatorsTitle} headers={[c.colIndicator, c.colProject, c.colBaseline, c.colActual, c.colTarget, c.colMeta]}>
                {indicatorPage.items.map((i) => (
                  <SimpleRow key={i.id}>
                    <SimpleCell>
                      <div className="font-medium text-text-primary">{i.name}</div>
                      <div className="text-caption-1-regular text-text-tertiary">{i.definition}</div>
                    </SimpleCell>
                    <SimpleCell>
                      <div className="flex flex-col gap-1">
                        <Link href={`/projects/${i.projectSlug}`} className="text-accent-600 hover:underline">{i.projectTitle}</Link>
                        <div className="flex flex-wrap gap-1">
                          <SectorBadge sector={i.sector} t={t} />
                        </div>
                      </div>
                    </SimpleCell>
                    <SimpleCell><span className="font-mono tabular-nums">{formatNumber(i.baseline)} {i.unit}</span></SimpleCell>
                    <SimpleCell><span className="font-mono font-semibold tabular-nums">{i.actual === null ? '—' : `${formatNumber(i.actual)} ${i.unit}`}</span></SimpleCell>
                    <SimpleCell><span className="font-mono tabular-nums">{formatNumber(i.target)} {i.unit}</span></SimpleCell>
                    <SimpleCell><span className="text-caption-1-regular text-text-tertiary">{i.periodStart ? `${formatDate(i.periodStart)}–${formatDate(i.periodEnd)}` : c.noPeriod} · {i.methodology} · {i.evidenceSource ?? i.source ?? '—'}</span></SimpleCell>
                  </SimpleRow>
                ))}
              </SimpleTable>
            )}
            <UrlPagination
              page={indicatorPage.page}
              totalPages={indicatorPage.totalPages}
              totalItems={indicatorPage.total}
              pageSize={indicatorPage.pageSize}
              pageKey="indPage"
            />
          </section>

          <section id="impact-projects" className="flex flex-col gap-3">
            <h2 className="text-title-2-semibold text-text-primary">{c.projectsTitle}</h2>
            <SimpleTable ariaLabel={c.projectsTitle} headers={[c.colProject, c.colStage, c.colCost, c.colCommit, c.colReported, c.colChecked]}>
              {projectPage.items.map((p) => (
                <SimpleRow key={p.id}>
                  <SimpleCell>
                    <div className="flex flex-col gap-0.5">
                      <Link href={`/projects/${p.slug}`} className="font-medium text-accent-600 hover:underline">{p.title}</Link>
                      <span className="text-caption-1-regular text-text-tertiary">{[p.village, p.panchayat, p.blockName].filter(Boolean).join(', ')}</span>
                    </div>
                  </SimpleCell>
                  <SimpleCell><ProjectStatusBadge status={p.status} label={tx.status[p.status]} /></SimpleCell>
                  <SimpleCell><span className="font-mono tabular-nums">{formatINR(p.estimatedBudget)}</span></SimpleCell>
                  <SimpleCell><span className="font-mono tabular-nums">{formatINR(p.fin.commit)}</span></SimpleCell>
                  <SimpleCell><span className="font-mono tabular-nums">{formatINR(p.fin.reported)}</span></SimpleCell>
                  <SimpleCell><span className="font-mono tabular-nums">{formatINR(p.fin.verified)}</span></SimpleCell>
                </SimpleRow>
              ))}
            </SimpleTable>
            <UrlPagination
              page={projectPage.page}
              totalPages={projectPage.totalPages}
              totalItems={projectPage.total}
              pageSize={projectPage.pageSize}
            />
          </section>
        </div>
      )}
    </Band>
  );
}
