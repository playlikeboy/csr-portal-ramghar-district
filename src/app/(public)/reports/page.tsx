import type {Metadata} from 'next';
import {RiBracesLine, RiMapPin2Line} from '@remixicon/react';
import {ButtonLink} from '@/components/base/buttons/button';
import {Band} from '@/components/public/blocks';
import {NothingYet} from '@/components/public/nothing-yet';
import {ReportPanel} from '@/components/public/reports/report-panel';
import {Illustration, PageDecor} from '@/components/illustrations';
import {JsonLd} from '@/components/seo/json-ld';
import {LiveRefresh} from '@/components/shell/live-refresh';
import {KpiTile, PageHeader, PortalPanel, ProjectStatusBadge} from '@/components/ui/common';
import {formatINRCompact, formatNumber} from '@/lib/format';
import {fmt, getLocale, getT} from '@/lib/i18n/server';
import {breadcrumbJsonLd} from '@/lib/seo';
import {publicPageMetadata} from '@/lib/seo-server';
import {getLiveStamp} from '@/server/live-stamp';
import {getImpactAnalytics, getPublicStats, parsePublicFilters} from '@/server/services/public';

export const revalidate = 300;

/** Rows of the project list shown on the page. The files hold every project. */
const PROJECT_ROWS = 8;

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('reports', '/reports');
}

const figure = (value: string) => <span className="font-mono tabular-nums">{value}</span>;

export default async function ReportsPage() {
  const [a, stats, t, locale, stamp] = await Promise.all([getImpactAnalytics(parsePublicFilters({})), getPublicStats(), getT(), getLocale(), getLiveStamp()]);
  const c = t.pages.reports;
  const col = c.cols;
  const title = Object.fromEntries(c.list.map((r) => [r.key, r.title]));

  return (
    <Band>
      <LiveRefresh stamp={stamp} everySeconds={60} />
      <JsonLd data={breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: c.crumb}])} />
      <div className="relative overflow-hidden">
        <PageDecor corners={false} className="opacity-80" />
        <div className="relative flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <PageHeader
            title={c.title}
            description={c.description}
            breadcrumbs={[{label: t.common.home, href: '/'}, {label: c.crumb}]}
            className="min-w-0 flex-1"
          />
          <Illustration
            src="/illustrations/scenes/reports-files.svg"
            alt=""
            aria-hidden
            width={240}
            height={158}
            className="mx-auto hidden h-24 w-auto object-contain lg:block"
          />
        </div>
      </div>

      {a.total === 0 ? (
        <NothingYet kind="projects" t={t} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
            <KpiTile label={col.projects} value={formatNumber(a.total)} />
            {stats.fundTillDate === null ? null : <KpiTile label={c.received} value={formatINRCompact(stats.fundTillDate)} />}
            <KpiTile label={col.sanctioned} value={formatINRCompact(a.finance.approved)} />
            <KpiTile label={col.released} value={formatINRCompact(a.finance.released)} />
            <KpiTile label={col.spent} value={formatINRCompact(a.finance.verified)} />
            <KpiTile label={col.people} value={formatNumber(a.beneficiaries)} />
          </div>

          <ReportPanel
            reportKey="portfolio"
            title={title.portfolio}
            headers={[col.project, col.block, col.stage, col.cost, col.spent, col.people]}
            rows={a.projects.slice(0, PROJECT_ROWS).map((p) => ({
              key: p.id,
              name: p.title,
              href: `/projects/${p.slug}`,
              cells: [
                (locale === 'hi' && p.blockNameHi) || p.blockName,
                <ProjectStatusBadge key="stage" status={p.status} label={t.tax.status[p.status]} />,
                figure(formatINRCompact(p.estimatedBudget)),
                figure(formatINRCompact(p.fin.verified)),
                figure(formatNumber(p.targetBeneficiaries)),
              ],
            }))}
            more={a.total > PROJECT_ROWS ? {href: '/projects', label: fmt(c.seeAll, {n: formatNumber(a.total)})} : undefined}
          />

          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
            <ReportPanel
              reportKey="block"
              title={title.block}
              headers={[col.block, col.projects, col.cost, col.people]}
              rows={a.geo
                .filter((g) => g.projects > 0)
                .map((g) => ({
                  key: g.key,
                  name: (locale === 'hi' && g.secondary) || g.label,
                  href: g.href,
                  cells: [figure(formatNumber(g.projects)), figure(formatINRCompact(g.estimated)), figure(formatNumber(g.beneficiaries))],
                }))}
            />
            <ReportPanel
              reportKey="sector"
              title={title.sector}
              headers={[col.sector, col.projects, col.cost, col.spent]}
              rows={a.bySector.map((s) => ({
                key: s.sector,
                name: t.tax.sectors[s.sector].label,
                href: `/impact?sector=${s.sector}`,
                cells: [figure(formatNumber(s.projects)), figure(formatINRCompact(s.estimated)), figure(formatINRCompact(s.verified))],
              }))}
            />
          </div>

          <ReportPanel
            reportKey="annual"
            title={title.annual}
            headers={[col.year, col.projects, col.completed, col.sanctioned, col.released, col.spent]}
            rows={a.summary.byYear.map((y) => ({
              key: y.key,
              name: y.key === '—' ? c.noYear : y.key,
              href: y.key === '—' ? undefined : `/impact?fy=${encodeURIComponent(y.key)}`,
              cells: [
                figure(formatNumber(y.approved)),
                figure(formatNumber(y.completed)),
                figure(formatINRCompact(y.sanctioned)),
                figure(formatINRCompact(y.released)),
                figure(formatINRCompact(y.verified)),
              ],
            }))}
          />
        </>
      )}

      <PortalPanel title={c.openData.title}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-body-regular text-text-secondary">{c.openData.text}</p>
          <div className="flex shrink-0 flex-wrap gap-2">
            <ButtonLink href="/api/open-data/projects" target="_blank" rel="noopener" variant="secondary" size="small" leadingIcon={RiBracesLine}>
              JSON
            </ButtonLink>
            <ButtonLink href="/api/open-data/projects?format=geojson" target="_blank" rel="noopener" variant="secondary" size="small" leadingIcon={RiMapPin2Line}>
              GeoJSON
            </ButtonLink>
          </div>
        </div>
      </PortalPanel>
      <PortalPanel tinted title={c.includedTitle}>
        <div className="flex flex-col gap-3">
          <ul className="flex flex-col gap-2 border-s-2 border-separator-border ps-4">
            <li>
              <div className="text-body-medium text-text-primary">{c.included}</div>
              <div className="text-body-2-regular text-text-secondary">{c.includedText}</div>
            </li>
            <li>
              <div className="text-body-medium text-text-primary">{c.notIncluded}</div>
              <div className="text-body-2-regular text-text-secondary">{c.notIncludedText}</div>
            </li>
            <li>
              <div className="text-body-medium text-text-primary">{c.filtered}</div>
              <div className="text-body-2-regular text-text-secondary">{c.filteredText}</div>
            </li>
          </ul>
          <p className="text-caption-1-regular text-text-tertiary">{c.nationalNote}</p>
        </div>
      </PortalPanel>
    </Band>
  );
}
