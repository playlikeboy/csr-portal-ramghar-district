import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Button} from '@astryxdesign/core/Button';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow} from '@astryxdesign/core/Table';
import {requirePageActor} from '@/server/authz';
import {can} from '@/server/rbac';
import {listBlocks, listDeptProjects, parseDeptFilters, STAGE_TABS, type StageTab} from '@/server/services/department';
import {PROJECT_STATUSES} from '@/server/db/schema';
import {STATUS_META} from '@/server/workflow';
import {PageHeader, ProjectStatusBadge, DemoTag} from '@/components/ui/common';
import {FilterBar} from '@/components/department/filter-bar';
import {UrlTabs, UrlPagination} from '@/components/department/url-tabs-pagination';
import {SECTOR_META, READINESS_LABEL, formatDate, formatINRCompact, formatNumber} from '@/lib/format';

export const metadata = {title: 'Department projects'};

export default async function DepartmentProjectsPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const actor = await requirePageActor({workspace: 'department'});
  const f = parseDeptFilters(await searchParams);
  const [{rows, total, tabs}, blocks] = await Promise.all([listDeptProjects(actor, f), listBlocks()]);
  const canCreate = can(actor.role, 'project.create');
  const from = total === 0 ? 0 : (f.page - 1) * f.pageSize + 1;
  const to = Math.min(total, f.page * f.pageSize);

  return (
    <Layout
      height="auto"
      contentWidth={1280}
      content={
        <LayoutContent padding={6}>
          <VStack gap={5}>
            <PageHeader
              title="Department projects"
              description="Every proposal your department has prepared, from draft to completion. Filters are saved in the address bar — share or bookmark any view."
              breadcrumbs={[{label: 'Department', href: '/department/dashboard'}, {label: 'Projects'}]}
              actions={canCreate ? <Button href="/department/projects/new" variant="primary" label="New proposal" /> : undefined}
            />
            <UrlTabs value={f.tab} tabs={(Object.keys(STAGE_TABS) as StageTab[]).map((k) => ({value: k, label: STAGE_TABS[k].label, count: tabs[k]}))} />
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
            <Card padding={0}>
              {rows.length === 0 ? (
                <EmptyState
                  title="No projects match these filters"
                  description={total === 0 && f.tab === 'all' && !f.q ? 'Your department has not created any proposals yet.' : 'Try removing a filter or switching tabs.'}
                  actions={canCreate ? <Button href="/department/projects/new" variant="primary" label="Create the first proposal" /> : undefined}
                />
              ) : (
                <Table density="balanced" hasHover>
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Project</TableHeaderCell>
                      <TableHeaderCell>Sector</TableHeaderCell>
                      <TableHeaderCell>Location</TableHeaderCell>
                      <TableHeaderCell>Status</TableHeaderCell>
                      <TableHeaderCell>Readiness</TableHeaderCell>
                      <TableHeaderCell>Est. cost</TableHeaderCell>
                      <TableHeaderCell>Beneficiaries</TableHeaderCell>
                      <TableHeaderCell>Updated</TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell>
                          <VStack gap={0.5}>
                            <Link href={`/department/projects/${r.id}`}>{r.title}</Link>
                            <HStack gap={1} vAlign="center" wrap="wrap">
                              <Text type="supporting" size="sm">
                                {r.referenceNumber}
                              </Text>
                              {r.reviewerUserId === actor.id ? <Text type="supporting" size="sm">· assigned to you</Text> : null}
                              <DemoTag isDemo={r.isDemo} compact />
                            </HStack>
                          </VStack>
                        </TableCell>
                        <TableCell>{SECTOR_META[r.sector].label}</TableCell>
                        <TableCell>{[r.village, r.blockName].filter(Boolean).join(', ')}</TableCell>
                        <TableCell>
                          <ProjectStatusBadge status={r.status} />
                        </TableCell>
                        <TableCell>{READINESS_LABEL[r.readinessStatus]}</TableCell>
                        <TableCell>
                          <Text hasTabularNumbers>{formatINRCompact(r.estimatedBudget)}</Text>
                        </TableCell>
                        <TableCell>
                          <Text hasTabularNumbers>{formatNumber(r.targetBeneficiaries)}</Text>
                        </TableCell>
                        <TableCell>{formatDate(r.updatedAt)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Card>
            <UrlPagination page={f.page} pageSize={f.pageSize} totalItems={total} />
          </VStack>
        </LayoutContent>
      }
    />
  );
}
