import type {Metadata} from 'next';
import {count, isNull} from 'drizzle-orm';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Button} from '@astryxdesign/core/Button';
import {Text} from '@astryxdesign/core/Text';
import {requirePageActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {activeFilterChips, filtersToQuery, listProjects, parseProjectFilters, PROJECT_SORTS} from '@/server/services/project-queries';
import {STATUS_META} from '@/server/workflow';
import type {ProjectStatus} from '@/server/db/schema';
import {formatINRCompact, formatNumber, READINESS_LABEL, SECTOR_META} from '@/lib/format';
import {PageHeader} from '@/components/ui/common';
import {ProjectFilterBar} from '@/components/admin/project-filter-bar';
import {FilterChips} from '@/components/admin/filter-chips';
import {ProjectTable} from '@/components/admin/project-table';
import {UrlPagination} from '@/components/admin/url-pagination';
import {ViewTabs} from '@/components/admin/view-tabs';
import {can} from '@/server/rbac';

export const metadata: Metadata = {title: 'Project bank'};

const PROJECT_VIEWS: Array<{value: string; label: string; statuses: ProjectStatus[]}> = [
  {value: 'all', label: 'All', statuses: []},
  {value: 'review', label: 'Awaiting review', statuses: ['SUBMITTED', 'UNDER_REVIEW', 'CHANGES_REQUESTED']},
  {value: 'decision', label: 'Awaiting decision', statuses: ['RECOMMENDED']},
  {value: 'listed', label: 'Approved & published', statuses: ['APPROVED_FOR_LISTING', 'PUBLISHED', 'INTEREST_RECEIVED', 'PARTNERSHIP_IN_PROGRESS', 'PARTNERSHIP_FORMALIZED']},
  {value: 'implementation', label: 'Implementation', statuses: ['IMPLEMENTATION']},
  {value: 'delayed', label: 'Delayed', statuses: ['DELAYED']},
  {value: 'completed', label: 'Completed', statuses: ['COMPLETED', 'CLOSED']},
];

const statusLabels = Object.fromEntries(Object.entries(STATUS_META).map(([k, v]) => [k, v.label]));
const sectorLabels = Object.fromEntries(Object.entries(SECTOR_META).map(([k, v]) => [k, v.label]));

export default async function AdminProjectsPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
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
  const countFor = (statuses: ProjectStatus[]) => viewCounts.filter((r) => statuses.length === 0 || statuses.includes(r.status)).reduce((a, r) => a + Number(r.n), 0);
  const currentStatus = [...(f.status ?? [])].sort().join(',');
  const currentView = PROJECT_VIEWS.find((v) => [...v.statuses].sort().join(',') === currentStatus)?.value ?? 'custom';
  const deptLabels = Object.fromEntries(result.facets.department.map((d) => [d.value, d.label]));
  const chips = activeFilterChips(f, '/admin/projects', {department: deptLabels, sector: sectorLabels, status: statusLabels, readiness: READINESS_LABEL});
  const exportQs = filtersToQuery(f, {page: undefined, pageSize: undefined});
  const exportHref = (format: string) => `/api/reports/projects${exportQs ? `${exportQs}&` : '?'}format=${format}`;

  return (
    <VStack gap={5} padding={6}>
      <PageHeader
        title="Project bank"
        description="Every proposal from draft to closure. Filters are saved in the address bar — copy the link to share this exact view."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Projects'}]}
        actions={
          can(actor.role, 'report.generate') ? (
            <>
              <Button label="Export CSV" href={exportHref('csv')} />
              <Button label="Export XLSX" href={exportHref('xlsx')} />
              <Button label="PDF report" href={exportHref('pdf')} />
            </>
          ) : undefined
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
      <Card>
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
      </Card>
      <FilterChips chips={chips} clearHref="/admin/projects" />
      <HStack gap={6} wrap="wrap">
        <Text type="supporting">
          <Text weight="semibold">{formatNumber(result.total)}</Text> projects
        </Text>
        <Text type="supporting">
          Estimated cost <Text weight="semibold">{formatINRCompact(result.totals.estimatedBudget)}</Text>
        </Text>
        <Text type="supporting">
          Approved cost <Text weight="semibold">{formatINRCompact(result.totals.approvedBudget)}</Text>
        </Text>
        <Text type="supporting">
          Target beneficiaries <Text weight="semibold">{formatNumber(result.totals.beneficiaries)}</Text> (estimates, may overlap)
        </Text>
      </HStack>
      <Card padding={0}>
        <ProjectTable rows={result.rows} hrefFor="/admin/projects/" />
      </Card>
      <UrlPagination page={result.page} pageSize={result.pageSize} total={result.total} />
    </VStack>
  );
}
