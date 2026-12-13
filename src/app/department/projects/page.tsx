import Link from 'next/link';
import {ButtonLink} from '@/components/base/buttons/button';
import {FilterBar} from '@/components/department/filter-bar';
import {UrlPagination, UrlTabs} from '@/components/department/url-tabs-pagination';
import {DemoTag, EmptyStateCard, PageHeader, ProjectStatusBadge, SurfaceCard} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {READINESS_LABEL, SECTOR_META, formatDate, formatINRCompact, formatNumber} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {PROJECT_STATUSES} from '@/server/db/schema';
import {can} from '@/server/rbac';
import {STAGE_TABS, listBlocks, listDeptProjects, parseDeptFilters, type StageTab} from '@/server/services/department';
import {STATUS_META} from '@/server/workflow';

export const metadata = {title: 'Department projects'};

export default async function DepartmentProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requirePageActor({workspace: 'department'});
  const f = parseDeptFilters(await searchParams);
  const [{rows, total, tabs}, blocks] = await Promise.all([listDeptProjects(actor, f), listBlocks()]);
  const canCreate = can(actor.role, 'project.create');
  const from = total === 0 ? 0 : (f.page - 1) * f.pageSize + 1;
  const to = Math.min(total, f.page * f.pageSize);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader
        title="Department projects"
        description="Every proposal your department has prepared, from draft to completion. Filters are saved in the address bar — share or bookmark any view."
        breadcrumbs={[{label: 'Department', href: '/department/dashboard'}, {label: 'Projects'}]}
        actions={
          canCreate ? (
            <ButtonLink href="/department/projects/new" variant="primary">
              New proposal
            </ButtonLink>
          ) : undefined
        }
      />

      <UrlTabs
        value={f.tab}
        tabs={(Object.keys(STAGE_TABS) as StageTab[]).map((k) => ({
          value: k,
          label: STAGE_TABS[k].label,
          count: tabs[k],
        }))}
      />

      <FilterBar
        resultLabel={`Showing ${from}–${to} of ${total} project${total === 1 ? '' : 's'}`}
        multi={[
          {key: 'sector', label: 'Sector', options: Object.entries(SECTOR_META).map(([value, m]) => ({value, label: m.label}))},
          {key: 'block', label: 'Block', options: blocks.map((b) => ({value: b.id, label: b.name}))},
          {key: 'status', label: 'Status', options: PROJECT_STATUSES.map((s) => ({value: s, label: STATUS_META[s].label}))},
          {key: 'readiness', label: 'Readiness', options: Object.entries(READINESS_LABEL).map(([value, label]) => ({value, label}))},
        ]}
        sortOptions={[
          {value: 'updated', label: 'Recently updated'},
          {value: 'budget_desc', label: 'Budget: high to low'},
          {value: 'budget_asc', label: 'Budget: low to high'},
          {value: 'title', label: 'Title A–Z'},
          {value: 'reference', label: 'Reference number'},
        ]}
      />

      <SurfaceCard padding="none">
        {rows.length === 0 ? (
          <div className="p-4">
            <EmptyStateCard
              title="No projects match these filters"
              description={
                total === 0 && f.tab === 'all' && !f.q
                  ? 'Your department has not created any proposals yet.'
                  : 'Try removing a filter or switching tabs.'
              }
              action={
                canCreate ? (
                  <ButtonLink href="/department/projects/new" variant="primary">
                    Create the first proposal
                  </ButtonLink>
                ) : undefined
              }
            />
          </div>
        ) : (
          <SimpleTable headers={['Project', 'Sector', 'Location', 'Status', 'Readiness', 'Est. cost', 'Beneficiaries', 'Updated']}>
            {rows.map((r) => (
              <SimpleRow key={r.id}>
                <SimpleCell>
                  <div className="flex flex-col gap-0.5">
                    <Link href={`/department/projects/${r.id}`} className="text-body-medium text-text-brand hover:underline">
                      {r.title}
                    </Link>
                    <div className="flex flex-wrap items-center gap-1.5 text-caption-1-regular text-text-secondary">
                      <span>{r.referenceNumber}</span>
                      {r.reviewerUserId === actor.id ? <span>· assigned to you</span> : null}
                      <DemoTag isDemo={r.isDemo} compact />
                    </div>
                  </div>
                </SimpleCell>
                <SimpleCell>{SECTOR_META[r.sector].label}</SimpleCell>
                <SimpleCell>{[r.village, r.blockName].filter(Boolean).join(', ')}</SimpleCell>
                <SimpleCell>
                  <ProjectStatusBadge status={r.status} />
                </SimpleCell>
                <SimpleCell>{READINESS_LABEL[r.readinessStatus]}</SimpleCell>
                <SimpleCell className="tabular-nums">{formatINRCompact(r.estimatedBudget)}</SimpleCell>
                <SimpleCell className="tabular-nums">{formatNumber(r.targetBeneficiaries)}</SimpleCell>
                <SimpleCell>{formatDate(r.updatedAt)}</SimpleCell>
              </SimpleRow>
            ))}
          </SimpleTable>
        )}
      </SurfaceCard>

      <UrlPagination page={f.page} pageSize={f.pageSize} totalItems={total} />
    </div>
  );
}
