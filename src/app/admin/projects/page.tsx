import type {Metadata} from 'next';
import {count, isNull} from 'drizzle-orm';
import {FilterChips} from '@/components/admin/filter-chips';
import {ProjectFilterBar} from '@/components/admin/project-filter-bar';
import {ProjectTable} from '@/components/admin/project-table';
import {UrlPagination} from '@/components/admin/url-pagination';
import {ViewTabs} from '@/components/admin/view-tabs';
import {ButtonLink} from '@/components/base/buttons/button';
import {PageHeader, SurfaceCard} from '@/components/ui/common';
import {READINESS_LABEL, SECTOR_META, formatINRCompact, formatNumber} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import type {ProjectStatus} from '@/server/db/schema';
import {can, projectPowers} from '@/server/rbac';
import {PROJECT_SORTS, activeFilterChips, filtersToQuery, listProjects, parseProjectFilters} from '@/server/services/project-queries';
import {STATUS_META} from '@/server/workflow';

export const metadata: Metadata = {title: 'Project bank'};

const PROJECT_VIEWS: Array<{value: string; label: string; statuses: ProjectStatus[]}> = [
  {value: 'all', label: 'All', statuses: []},
  {value: 'review', label: 'Awaiting review', statuses: ['SUBMITTED', 'UNDER_REVIEW', 'CHANGES_REQUESTED']},
  {value: 'decision', label: 'Awaiting decision', statuses: ['RECOMMENDED']},
  {
    value: 'listed',
    label: 'Approved & published',
    statuses: ['APPROVED_FOR_LISTING', 'PUBLISHED', 'INTEREST_RECEIVED', 'PARTNERSHIP_IN_PROGRESS', 'PARTNERSHIP_FORMALIZED'],
  },
  {value: 'implementation', label: 'Implementation', statuses: ['IMPLEMENTATION']},
  {value: 'delayed', label: 'Delayed', statuses: ['DELAYED']},
  {value: 'completed', label: 'Completed', statuses: ['COMPLETED', 'CLOSED']},
];

const statusLabels = Object.fromEntries(Object.entries(STATUS_META).map(([k, v]) => [k, v.label]));
const sectorLabels = Object.fromEntries(Object.entries(SECTOR_META).map(([k, v]) => [k, v.label]));

export default async function AdminProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requirePageActor({workspace: 'admin', permission: 'project.view_internal'});
  const sp = await searchParams;
  const f = parseProjectFilters(sp);
  const [result, viewCounts] = await Promise.all([
    listProjects(actor, f),
    getDb()
      .select({status: schema.project.status, n: count()})
      .from(schema.project)
      .where(isNull(schema.project.deletedAt))
      .groupBy(schema.project.status),
  ]);
  const countFor = (statuses: ProjectStatus[]) =>
    viewCounts.filter((r) => statuses.length === 0 || statuses.includes(r.status)).reduce((a, r) => a + Number(r.n), 0);
  const currentStatus = [...(f.status ?? [])].sort().join(',');
  const currentView = PROJECT_VIEWS.find((v) => [...v.statuses].sort().join(',') === currentStatus)?.value ?? 'custom';
  const deptLabels = Object.fromEntries(result.facets.department.map((d) => [d.value, d.label]));
  const chips = activeFilterChips(f, '/admin/projects', {
    department: deptLabels,
    sector: sectorLabels,
    status: statusLabels,
    readiness: READINESS_LABEL,
  });
  const exportQs = filtersToQuery(f, {page: undefined, pageSize: undefined});
  const exportHref = (format: string) => `/api/reports/projects${exportQs ? `${exportQs}&` : '?'}format=${format}`;

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        title="Project bank"
        description="Every proposal from draft to closure. Filters are saved in the address bar — copy the link to share this exact view."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Projects'}]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {can(actor.role, 'project.create') ? (
              <ButtonLink href="/admin/projects/new" size="small" variant="primary">
                + New Project
              </ButtonLink>
            ) : null}
            {can(actor.role, 'report.generate')
              ? (['csv', 'xlsx', 'pdf'] as const).map((fmt) => (
                  <a
                    key={fmt}
                    href={exportHref(fmt)}
                    download
                    className="inline-flex h-8 items-center border border-border-button-default bg-background-primary-default px-3 text-body-2-medium text-text-primary transition-colors hover:bg-background-secondary-hover"
                  >
                    {fmt === 'pdf' ? 'PDF report' : `Export ${fmt.toUpperCase()}`}
                  </a>
                ))
              : null}
          </div>
        }
      />

      <ViewTabs
        current={currentView}
        views={PROJECT_VIEWS.map((v) => ({
          value: v.value,
          label: v.label,
          count: countFor(v.statuses),
          href: `/admin/projects${filtersToQuery({...f, status: undefined}, {status: v.statuses.length ? v.statuses : undefined})}`,
        }))}
      />

      <SurfaceCard className="min-w-0">
        <ProjectFilterBar
          sorts={PROJECT_SORTS}
          facets={{
            sector: result.facets.sector.map((o) => ({...o, label: sectorLabels[o.value] ?? o.label})),
            block: result.facets.block,
            panchayat: result.facets.panchayat,
            department: result.facets.department,
            status: result.facets.status.map((o) => ({...o, label: statusLabels[o.value] ?? o.label})),
            readiness: result.facets.readiness.map((o) => ({...o, label: READINESS_LABEL[o.value] ?? o.label})),
          }}
        />
      </SurfaceCard>

      <FilterChips chips={chips} clearHref="/admin/projects" />

      <div className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-2 text-body-2-regular text-text-secondary">
        <span>
          <strong className="font-semibold text-text-primary tabular-nums">{formatNumber(result.total)}</strong> projects
        </span>
        <span>
          Estimated cost <strong className="font-semibold text-text-primary tabular-nums">{formatINRCompact(result.totals.estimatedBudget)}</strong>
        </span>
        <span>
          Approved cost <strong className="font-semibold text-text-primary tabular-nums">{formatINRCompact(result.totals.approvedBudget)}</strong>
        </span>
        <span>
          Target beneficiaries <strong className="font-semibold text-text-primary tabular-nums">{formatNumber(result.totals.beneficiaries)}</strong> (estimates, may overlap)
        </span>
      </div>

      <SurfaceCard padding="none" className="min-w-0 overflow-hidden">
        <div className="min-w-0 overflow-x-auto">
          <ProjectTable rows={result.rows} hrefFor="/admin/projects/" powers={projectPowers(actor.role)} />
        </div>
      </SurfaceCard>

      <UrlPagination page={result.page} pageSize={result.pageSize} total={result.total} />
    </div>
  );
}
