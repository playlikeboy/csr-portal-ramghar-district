import type {Metadata} from 'next';
import {ExportButtons} from '@/components/reports/export-buttons';
import {UrlFilters, type FilterField} from '@/components/reports/url-filters';
import {KpiTile, PageHeader, SurfaceCard, ToneChip} from '@/components/ui/common';
import {READINESS_LABEL} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {DATE_BASIS_LABEL, applyFilters, filterOptions, filtersToParams, loadProjectFacts, parseAnalyticsFilters} from '@/server/services/analytics';
import {REPORT_TYPES, type ReportType} from '@/server/services/reports';

export const metadata: Metadata = {title: 'Reports'};

const GROUPS: Array<{title: string; description: string; types: ReportType[]}> = [
  {title: 'Portfolio', description: 'What is in the project bank and where.', types: ['portfolio', 'block', 'sector', 'department', 'organization']},
  {title: 'Money and delivery', description: 'Reported finances and physical progress.', types: ['financial', 'progress', 'delayed']},
  {
    title: 'Results and periods',
    description: 'Impact indicators and period summaries for meetings and annual reports.',
    types: ['impact', 'quarterly', 'annual'],
  },
];

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePageActor({workspace: 'admin', permission: 'report.generate', next: '/admin/reports'});
  const sp = await searchParams;
  const filters = parseAnalyticsFilters(sp);
  const all = await loadProjectFacts();
  const facts = applyFilters(all, filters);
  const opts = filterOptions(all);
  const qs = filtersToParams(filters).toString();
  const blocks = new Set(facts.map((f) => f.blockName)).size;
  const delayed = facts.filter((f) => f.status === 'DELAYED' || f.milestonesDelayed > 0).length;
  const completed = facts.filter((f) => f.status === 'COMPLETED').length;

  const fields: FilterField[] = [
    {key: 'fy', label: 'Financial year', type: 'multi', options: opts.fys},
    {
      key: 'basis',
      label: 'Assign period by',
      type: 'select',
      placeholder: DATE_BASIS_LABEL.created,
      width: 240,
      options: (Object.keys(DATE_BASIS_LABEL) as Array<keyof typeof DATE_BASIS_LABEL>).map((k) => ({value: k, label: DATE_BASIS_LABEL[k]})),
    },
    {key: 'block', label: 'Block', type: 'multi', options: opts.blocks},
    {key: 'sector', label: 'Sector', type: 'multi', options: opts.sectors},
    {key: 'department', label: 'Department', type: 'multi', options: opts.departments, width: 240},
    {key: 'org', label: 'Organization', type: 'multi', options: opts.orgs, width: 240},
    {key: 'stage', label: 'Lifecycle stage', type: 'multi', options: opts.stages},
    {key: 'status', label: 'Status', type: 'multi', options: opts.statuses, width: 220},
    {key: 'readiness', label: 'Readiness', type: 'multi', options: opts.readiness.map((r) => ({...r, label: READINESS_LABEL[r.value] ?? r.value}))},
  ];

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-6">
      <PageHeader
        title="Reports"
        description="Download meeting-ready reports as PDF, Excel or CSV. Set the filters once; every report below uses them. Each file states its filters, definitions and source, and every download is recorded in the audit trail."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Reports'}]}
      />

      <SurfaceCard className="min-w-0">
        <UrlFilters fields={fields} resultCount={facts.length} resultLabel={`of ${all.length} projects in scope`} />
      </SurfaceCard>

      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile
          label="Projects in scope"
          value={facts.length.toLocaleString('en-IN')}
          definition="Projects matching the filters above (excluding deleted records)."
        />
        <KpiTile label="Blocks covered" value={String(blocks)} definition="Distinct blocks with at least one project in scope." />
        <KpiTile
          label="Delayed or overdue"
          value={String(delayed)}
          definition="Projects marked delayed, or with at least one delayed milestone."
        />
        <KpiTile
          label="Completed"
          value={String(completed)}
          definition="Projects marked completed or formally closed within the current filter scope."
        />
      </div>

      {GROUPS.map((g) => (
        <section key={g.title} className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-title-3-semibold text-text-primary">{g.title}</h2>
            <p className="text-body-2-regular text-text-secondary">{g.description}</p>
          </div>
          <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {g.types.map((t) => (
              <SurfaceCard key={t} className="min-w-0">
                <div className="flex min-w-0 flex-col gap-3">
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <h3 className="break-words text-headline-medium text-text-primary">{REPORT_TYPES[t].title}</h3>
                      {t === 'financial' ? <ToneChip tone="blue" label="7 categories" /> : null}
                    </div>
                    <p className="text-body-2-regular text-text-secondary">{REPORT_TYPES[t].description}</p>
                  </div>
                  <ExportButtons endpoint={`/api/reports/${t}`} keepParams={false} extra={Object.fromEntries(new URLSearchParams(qs))} />
                </div>
              </SurfaceCard>
            ))}
          </div>
        </section>
      ))}

      <SurfaceCard tone="muted" title="Public data downloads">
        <p className="break-words text-body-2-regular text-text-secondary">
          Citizens and companies can download the published portfolio, block-wise, sector-wise and annual summaries without signing in at{' '}
          <code className="break-all rounded bg-background-tertiary-default px-1.5 py-0.5 font-mono text-caption-1-regular">/api/reports/public</code>. Those
          files contain only projects listed publicly, and never coordinates of sensitive sites.
        </p>
      </SurfaceCard>
    </div>
  );
}
