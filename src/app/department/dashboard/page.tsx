import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Button} from '@astryxdesign/core/Button';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {List, ListItem} from '@astryxdesign/core/List';
import {requirePageActor} from '@/server/authz';
import {can} from '@/server/rbac';
import {deptDashboard, getDepartment} from '@/server/services/department';
import {STATUS_META} from '@/server/workflow';
import {PageHeader, ProjectStatusBadge, DemoTag} from '@/components/ui/common';
import {DrillBarChart, DrillDonut} from '@/components/admin/charts';
import {SECTOR_META, formatDate, formatDateTime, formatINRCompact} from '@/lib/format';

export const metadata = {title: 'Department dashboard'};

const STAGE_TO_TAB: Record<string, string> = {Proposal: 'drafts', Verification: 'review', Approval: 'review', Listing: 'listed', Partnership: 'listed', Implementation: 'implementation', Impact: 'closed'};

function Kpi({label, value, href, hint}: {label: string; value: number | string; href: string; hint: string}) {
  return (
    <ClickableCard href={href} label={`${label}: ${value}. ${hint}`}>
      <VStack gap={1}>
        <Text type="supporting">{label}</Text>
        <Text size="3xl" weight="semibold" hasTabularNumbers>
          {value}
        </Text>
        <Text type="supporting" size="xsm">
          {hint}
        </Text>
      </VStack>
    </ClickableCard>
  );
}

export default async function DepartmentDashboard() {
  const actor = await requirePageActor({workspace: 'department'});
  const [d, dept] = await Promise.all([deptDashboard(actor), actor.departmentId ? getDepartment(actor.departmentId) : null]);
  const isReviewer = can(actor.role, 'project.review_department');
  const hasDemo = d.returned.some((r) => r.isDemo);
  const firstName = actor.name.replace(/\s*\(Demo\)$/, '').split(' ')[0];

  return (
    <Layout
      height="auto"
      contentWidth={1280}
      content={
        <LayoutContent padding={6}>
          <VStack gap={6}>
            <PageHeader
              title={`Namaste, ${firstName}`}
              description={`${dept?.name ?? 'Your department'} · ${isReviewer ? 'Review and verify proposals before they reach the district.' : 'Prepare proposals, respond to reviewers and track your projects.'}`}
              actions={
                <>
                  {can(actor.role, 'project.create') ? <Button href="/department/projects/new" variant="primary" label="New proposal" /> : null}
                  {isReviewer ? <Button href="/department/reviews" variant={can(actor.role, 'project.create') ? 'secondary' : 'primary'} label="Open review queue" /> : null}
                  <Button href="/department/projects" label="All projects" />
                </>
              }
            />

            <Grid columns={{minWidth: 150, max: 4, repeat: 'fill'}} gap={3}>
              <Kpi label="Drafts" value={d.kpis.drafts} href="/department/projects?status=DRAFT" hint="Not yet submitted" />
              <Kpi label="Submitted" value={d.kpis.submitted} href="/department/projects?status=SUBMITTED" hint="Awaiting department review" />
              <Kpi label="Under review" value={d.kpis.underReview} href="/department/projects?tab=review" hint="Department, district or authority" />
              <Kpi label="Changes requested" value={d.kpis.changesRequested} href="/department/projects?status=CHANGES_REQUESTED" hint="Returned to you" />
              <Kpi label="Approved & listed" value={d.kpis.approvedListed} href="/department/projects?tab=listed" hint="Open to CSR partners" />
              <Kpi label="In implementation" value={d.kpis.implementation} href="/department/projects?tab=implementation" hint="Including delayed" />
              <Kpi label="Delayed" value={d.kpis.delayed} href="/department/projects?status=DELAYED" hint="Needs attention" />
              <Kpi label="Pipeline value" value={formatINRCompact(d.kpis.pipelineBudget)} href="/department/reports" hint="Estimated cost, excl. rejected/archived" />
            </Grid>

            <Grid columns={{minWidth: 380, repeat: 'fit'}} gap={4} align="start">
              <Card>
                <VStack gap={3}>
                  <HStack hAlign="between" vAlign="center">
                    <Heading level={2}>Pipeline by stage</Heading>
                    <Text type="supporting" size="sm">
                      Click a bar to drill in
                    </Text>
                  </HStack>
                  <DrillBarChart label="Department projects by lifecycle stage" data={d.stageFunnel.map((s) => ({label: s.stage, value: s.n, href: `/department/projects?tab=${STAGE_TO_TAB[s.stage]}`}))} color="teal" />
                </VStack>
              </Card>
              <Card>
                <VStack gap={3}>
                  <Heading level={2}>Estimated cost by sector</Heading>
                  {d.budgetBySector.length === 0 ? (
                    <EmptyState isCompact title="No proposals yet" />
                  ) : (
                    <DrillDonut
                      label="Estimated cost by sector"
                      data={d.budgetBySector.map((s) => ({label: SECTOR_META[s.sector].label, value: Number(s.budget), href: `/department/projects?sector=${s.sector}`, secondary: `${s.n} project${s.n === 1 ? '' : 's'}`}))}
                    />
                  )}
                </VStack>
              </Card>
            </Grid>

            <VStack gap={3}>
              <HStack gap={2} vAlign="center">
                <Heading level={2}>Your action needed</Heading>
                {hasDemo ? <DemoTag compact /> : null}
              </HStack>
              <Grid columns={{minWidth: 320, repeat: 'fit'}} gap={4} align="start">
                <Card>
                  <VStack gap={2}>
                    <HStack hAlign="between" vAlign="center">
                      <Text weight="semibold">Returned for changes</Text>
                      <Badge variant={d.returned.length ? 'warning' : 'neutral'} label={String(d.returned.length)} />
                    </HStack>
                    {d.returned.length === 0 ? (
                      <Text type="supporting">Nothing returned. Well done.</Text>
                    ) : (
                      <List hasDividers density="compact">
                        {d.returned.map((r) => (
                          <ListItem key={r.id} href={`/department/projects/${r.id}`} label={r.title} description={`${r.referenceNumber} · returned ${formatDate(r.updatedAt)}`} />
                        ))}
                      </List>
                    )}
                  </VStack>
                </Card>
                <Card>
                  <VStack gap={2}>
                    <HStack hAlign="between" vAlign="center">
                      <Text weight="semibold">{isReviewer ? 'Awaiting your review' : 'Waiting on department review'}</Text>
                      <Badge variant={d.reviewQueue.length ? 'info' : 'neutral'} label={String(d.reviewQueue.length)} />
                    </HStack>
                    {d.reviewQueue.length === 0 ? (
                      <Text type="supporting">The review queue is empty.</Text>
                    ) : (
                      <List hasDividers density="compact">
                        {d.reviewQueue.map((r) => (
                          <ListItem
                            key={r.id}
                            href={`/department/projects/${r.id}${isReviewer ? '?view=review' : ''}`}
                            label={r.title}
                            description={`${r.referenceNumber} · ${STATUS_META[r.status].label}${r.reviewerUserId === actor.id ? ' · assigned to you' : ''}`}
                          />
                        ))}
                      </List>
                    )}
                  </VStack>
                </Card>
                <Card>
                  <VStack gap={2}>
                    <HStack hAlign="between" vAlign="center">
                      <Text weight="semibold">Overdue milestones</Text>
                      <Badge variant={d.overdue.length ? 'error' : 'neutral'} label={String(d.overdue.length)} />
                    </HStack>
                    {d.overdue.length === 0 ? (
                      <Text type="supporting">No overdue milestones.</Text>
                    ) : (
                      <List hasDividers density="compact">
                        {d.overdue.map((m) => (
                          <ListItem key={m.id} href={`/department/projects/${m.projectId}?view=milestones`} label={m.title} description={`${m.referenceNumber} · due ${formatDate(m.dueDate)}`} />
                        ))}
                      </List>
                    )}
                  </VStack>
                </Card>
              </Grid>
            </VStack>

            <Card>
              <VStack gap={3}>
                <Heading level={2}>Recent decisions on your projects</Heading>
                {d.recent.length === 0 ? (
                  <EmptyState isCompact title="No decisions yet" description="Recommendations, approvals and returns will appear here." />
                ) : (
                  <List hasDividers>
                    {d.recent.map((r) => (
                      <ListItem
                        key={r.id}
                        href={`/department/projects/${r.projectId}?view=history`}
                        align="start"
                        label={
                          <HStack gap={2} vAlign="center" wrap="wrap">
                            <Text weight="medium">{r.title}</Text>
                            <ProjectStatusBadge status={r.toStatus} />
                          </HStack>
                        }
                        description={`${r.referenceNumber} · ${r.actorName ?? 'System'} · ${formatDateTime(r.createdAt)}${r.reference ? ` · Ref ${r.reference}` : ''}${r.reason ? ` — ${r.reason}` : ''}`}
                      />
                    ))}
                  </List>
                )}
              </VStack>
            </Card>
          </VStack>
        </LayoutContent>
      }
    />
  );
}
