import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {Heading} from '@astryxdesign/core/Heading';
import {ProgressBar} from '@/components/ui/progress';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow} from '@astryxdesign/core/Table';
import {requirePageActor} from '@/server/authz';
import {can} from '@/server/rbac';
import {deptMonitoring} from '@/server/services/department';
import {PageHeader, ProjectStatusBadge, DemoTag, KpiTile} from '@/components/ui/common';
import {ProgressReviewButtons} from '@/components/monitoring/review-actions';
import {LinkTabs} from '@/components/department/url-tabs-pagination';
import {MILESTONE_LABEL, formatDate, formatDateTime} from '@/lib/format';

export const metadata = {title: 'Monitoring'};

const today = () => new Date().toISOString().slice(0, 10);
const in30 = () => new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

export default async function DepartmentMonitoringPage({searchParams}: {searchParams: Promise<{view?: string}>}) {
  const actor = await requirePageActor({workspace: 'department'});
  const {view: raw} = await searchParams;
  const {projects, milestones, updates} = await deptMonitoring(actor);
  const t = today();
  const soon = in30();
  const open = milestones.filter((m) => m.status !== 'COMPLETED');
  const overdue = open.filter((m) => m.dueDate < t);
  const dueSoon = open.filter((m) => m.dueDate >= t && m.dueDate <= soon);
  const pending = updates.filter((u) => u.status === 'SUBMITTED' || u.status === 'FLAGGED');
  const canReview = can(actor.role, 'progress.review');
  const view = ['overdue', 'due', 'all', 'updates'].includes(raw ?? '') ? raw! : overdue.length ? 'overdue' : 'due';
  const pById = new Map(projects.map((p) => [p.id, p]));
  const shown = view === 'overdue' ? overdue : view === 'due' ? dueSoon : milestones;

  return (
    <Layout
      height="auto"
      contentWidth={1280}
      content={
        <LayoutContent padding={6}>
          <VStack gap={5}>
            <PageHeader
              title="Monitoring"
              description="Milestones and progress reports for your department's projects in partnership or implementation."
              breadcrumbs={[{label: 'Department', href: '/department/dashboard'}, {label: 'Monitoring'}]}
            />
            <Grid columns={{minWidth: 180, repeat: 'fill'}} gap={3}>
              <KpiTile label="Projects monitored" value={projects.length} definition="Partnership formalized, implementation, delayed or completed" />
              <KpiTile label="Overdue milestones" value={overdue.length} definition="Past due date and not completed" />
              <KpiTile label="Due in 30 days" value={dueSoon.length} definition="Open milestones due within 30 days" />
              <KpiTile label="Progress reports to review" value={pending.length} definition="Submitted or flagged updates from implementing agencies" />
            </Grid>
            {projects.length === 0 ? (
              <Card>
                <EmptyState title="No projects under monitoring yet" description="Projects appear here once a CSR partnership is formalized." />
              </Card>
            ) : (
              <>
                <LinkTabs
                  value={view}
                  tabs={[
                    {value: 'overdue', label: 'Overdue', count: overdue.length},
                    {value: 'due', label: 'Due in 30 days', count: dueSoon.length},
                    {value: 'all', label: 'All milestones', count: milestones.length},
                    {value: 'updates', label: 'Progress reports', count: updates.length},
                  ]}
                />
                {view !== 'updates' ? (
                  <Card padding={0}>
                    {shown.length === 0 ? (
                      <EmptyState isCompact title="Nothing here" description="No milestones in this view." />
                    ) : (
                      <Table hasHover>
                        <TableHeader>
                          <TableRow>
                            <TableHeaderCell>Milestone</TableHeaderCell>
                            <TableHeaderCell>Project</TableHeaderCell>
                            <TableHeaderCell>Due</TableHeaderCell>
                            <TableHeaderCell>Status</TableHeaderCell>
                            <TableHeaderCell>Progress</TableHeaderCell>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {shown.map((m) => {
                            const p = pById.get(m.projectId);
                            const late = m.status !== 'COMPLETED' && m.dueDate < t;
                            return (
                              <TableRow key={m.id}>
                                <TableCell>
                                  <VStack gap={0.5}>
                                    <Link href={`/department/projects/${m.projectId}?view=milestones`}>{m.title}</Link>
                                    {m.deliverable ? <Text type="supporting" size="sm">{m.deliverable}</Text> : null}
                                  </VStack>
                                </TableCell>
                                <TableCell>
                                  <HStack gap={1} vAlign="center" wrap="wrap">
                                    <Text size="sm">{p?.referenceNumber}</Text>
                                    <DemoTag isDemo={p?.isDemo} compact />
                                  </HStack>
                                </TableCell>
                                <TableCell>
                                  <HStack gap={1} vAlign="center">
                                    <Text hasTabularNumbers>{formatDate(m.dueDate)}</Text>
                                    {late ? <Badge variant="error" label="Overdue" /> : null}
                                  </HStack>
                                </TableCell>
                                <TableCell>
                                  <Badge variant={MILESTONE_LABEL[m.status].tone} label={MILESTONE_LABEL[m.status].label} />
                                </TableCell>
                                <TableCell>
                                  <HStack gap={2} vAlign="center">
                                    <ProgressBar value={m.progressPercent} label={`${m.title} progress`} isLabelHidden />
                                    <Text size="sm" hasTabularNumbers>{`${m.progressPercent}%`}</Text>
                                  </HStack>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    )}
                  </Card>
                ) : (
                  <VStack gap={3}>
                    {!canReview && pending.length ? <Text type="supporting">Your department reviewer accepts or returns these reports.</Text> : null}
                    {updates.length === 0 ? (
                      <Card>
                        <EmptyState isCompact title="No progress reports yet" description="Implementing agencies submit periodic progress here." />
                      </Card>
                    ) : (
                      updates.map((u) => {
                        const p = pById.get(u.projectId);
                        return (
                          <Card key={u.id}>
                            <VStack gap={2}>
                              <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                                <HStack gap={2} vAlign="center" wrap="wrap">
                                  <Heading level={3}>{`${formatDate(u.periodStart)} – ${formatDate(u.periodEnd)}`}</Heading>
                                  <Badge variant={u.status === 'ACCEPTED' ? 'success' : u.status === 'SUBMITTED' ? 'info' : 'warning'} label={u.status.charAt(0) + u.status.slice(1).toLowerCase()} />
                                  <DemoTag isDemo={p?.isDemo} compact />
                                </HStack>
                                <Link href={`/department/projects/${u.projectId}`}>{p?.referenceNumber ?? 'Project'}</Link>
                              </HStack>
                              <Text type="supporting" size="sm">
                                {`${u.orgName ?? 'Implementing agency'} · submitted ${formatDateTime(u.createdAt)}${u.physicalProgressValue != null ? ` · ${u.physicalProgressValue} ${u.physicalProgressUnit ?? ''}` : ''}`}
                              </Text>
                              <Text as="p">{u.narrative}</Text>
                              {canReview && (u.status === 'SUBMITTED' || u.status === 'FLAGGED') ? (
                                <ProgressReviewButtons updateId={u.id} context={`${p?.referenceNumber ?? ''} · ${formatDate(u.periodStart)} – ${formatDate(u.periodEnd)}`} />
                              ) : null}
                            </VStack>
                          </Card>
                        );
                      })
                    )}
                  </VStack>
                )}
                <Card>
                  <VStack gap={2}>
                    <Heading level={2}>Projects under monitoring</Heading>
                    <Grid columns={{minWidth: 280, repeat: 'fill'}} gap={2}>
                      {projects.map((p) => (
                        <HStack key={p.id} gap={2} vAlign="center" wrap="wrap">
                          <Link href={`/department/projects/${p.id}?view=milestones`}>{p.title}</Link>
                          <ProjectStatusBadge status={p.status} />
                        </HStack>
                      ))}
                    </Grid>
                  </VStack>
                </Card>
              </>
            )}
          </VStack>
        </LayoutContent>
      }
    />
  );
}
