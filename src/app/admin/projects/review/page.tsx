import type {Metadata} from 'next';
import {and, desc, eq, inArray, isNull, sql} from 'drizzle-orm';
import {alias} from 'drizzle-orm/pg-core';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {Link} from '@astryxdesign/core/Link';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {requirePageActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import type {ProjectStatus} from '@/server/db/schema';
import {STATUS_META} from '@/server/workflow';
import {formatDate, formatINRCompact, SECTOR_META} from '@/lib/format';
import {PageHeader} from '@/components/ui/common';

export const metadata: Metadata = {title: 'Review queue'};

/** Service-level targets (days in stage) used for the SLA colour. Indicative; set by the district. */
const STAGES: Array<{status: ProjectStatus; title: string; who: string; slaDays: number}> = [
  {status: 'SUBMITTED', title: 'Submitted — to be picked up', who: 'District nodal officer assigns a reviewer or starts review', slaDays: 3},
  {status: 'UNDER_REVIEW', title: 'Under review', who: 'Department reviewer and nodal officer verify the proposal', slaDays: 10},
  {status: 'CHANGES_REQUESTED', title: 'Returned for changes', who: 'Originating department revises and resubmits', slaDays: 14},
  {status: 'RECOMMENDED', title: 'Awaiting competent-authority decision', who: 'Deputy Commissioner or delegated authority', slaDays: 7},
  {status: 'APPROVED_FOR_LISTING', title: 'Approved — ready to publish', who: 'Nodal officer publishes the listing', slaDays: 5},
];

export default async function ReviewQueuePage() {
  await requirePageActor({workspace: 'admin', permission: 'project.view_internal'});
  const db = getDb();
  const reviewer = alias(schema.user, 'reviewer');
  const lastChange = db
    .select({projectId: schema.projectStatusHistory.projectId, at: sql<Date>`max(${schema.projectStatusHistory.createdAt})`.as('at')})
    .from(schema.projectStatusHistory)
    .groupBy(schema.projectStatusHistory.projectId)
    .as('last_change');
  const rows = await db
    .select({
      id: schema.project.id,
      ref: schema.project.referenceNumber,
      title: schema.project.title,
      status: schema.project.status,
      sector: schema.project.sector,
      cost: schema.project.estimatedBudget,
      dept: schema.department.shortName,
      deptName: schema.department.name,
      block: schema.administrativeUnit.name,
      reviewerName: reviewer.name,
      updatedAt: schema.project.updatedAt,
      since: lastChange.at,
      isDemo: schema.project.isDemo,
    })
    .from(schema.project)
    .innerJoin(schema.department, eq(schema.department.id, schema.project.departmentId))
    .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, schema.project.blockId))
    .leftJoin(reviewer, eq(reviewer.id, schema.project.reviewerUserId))
    .leftJoin(lastChange, eq(lastChange.projectId, schema.project.id))
    .where(and(isNull(schema.project.deletedAt), inArray(schema.project.status, STAGES.map((s) => s.status))))
    .orderBy(desc(schema.project.updatedAt));

  const now = Date.now();
  const age = (r: (typeof rows)[number]) => Math.max(0, Math.floor((now - new Date(r.since ?? r.updatedAt).getTime()) / 86400000));
  const overdue = rows.filter((r) => age(r) > (STAGES.find((s) => s.status === r.status)?.slaDays ?? 99)).length;

  return (
    <VStack gap={5} padding={6}>
      <PageHeader
        title="Review queue"
        description="Proposals waiting on someone, grouped by stage and oldest first. Days in stage are counted from the last status change."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Projects', href: '/admin/projects'}, {label: 'Review queue'}]}
      />
      <Grid columns={{minWidth: 170, repeat: 'fill'}} gap={3}>
        {STAGES.map((s) => (
          <Card key={s.status}>
            <VStack gap={1}>
              <Text type="supporting" size="sm">
                {STATUS_META[s.status].label}
              </Text>
              <Text size="2xl" weight="semibold" hasTabularNumbers>
                {rows.filter((r) => r.status === s.status).length}
              </Text>
              <Text type="supporting" size="xsm">
                Target: {s.slaDays} days in stage
              </Text>
            </VStack>
          </Card>
        ))}
        <Card>
          <VStack gap={1}>
            <Text type="supporting" size="sm">
              Past target
            </Text>
            <Text size="2xl" weight="semibold" hasTabularNumbers>
              {overdue}
            </Text>
            <Text type="supporting" size="xsm">
              Items older than their stage target
            </Text>
          </VStack>
        </Card>
      </Grid>
      {STAGES.map((s) => {
        const items = rows.filter((r) => r.status === s.status).sort((a, b) => age(b) - age(a));
        return (
          <Card key={s.status}>
            <VStack gap={3}>
              <HStack gap={2} hAlign="between" vAlign="center" wrap="wrap">
                <VStack gap={0.5}>
                  <HStack gap={2} vAlign="center">
                    <Heading level={2}>{s.title}</Heading>
                    <Badge variant="neutral" label={String(items.length)} />
                  </HStack>
                  <Text type="supporting" size="sm">
                    {s.who}. Target {s.slaDays} days.
                  </Text>
                </VStack>
                <Link href={`/admin/projects?status=${s.status}`}>Open in project bank →</Link>
              </HStack>
              {items.length === 0 ? (
                <EmptyState isCompact title="Nothing waiting at this stage" />
              ) : (
                <Table density="compact" hasHover>
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Project</TableHeaderCell>
                      <TableHeaderCell>Department</TableHeaderCell>
                      <TableHeaderCell>Block</TableHeaderCell>
                      <TableHeaderCell>Est. cost</TableHeaderCell>
                      <TableHeaderCell>Reviewer</TableHeaderCell>
                      <TableHeaderCell>In stage since</TableHeaderCell>
                      <TableHeaderCell>Age</TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((r) => {
                      const days = age(r);
                      const late = days > s.slaDays;
                      const near = !late && days >= s.slaDays * 0.7;
                      return (
                        <TableRow key={r.id}>
                          <TableCell>
                            <VStack gap={0.5}>
                              <Link href={`/admin/projects/${r.id}?tab=review`}>{r.title}</Link>
                              <HStack gap={1} vAlign="center">
                                <Text type="supporting" size="sm">
                                  {r.ref} · {SECTOR_META[r.sector].label}
                                </Text>
                                {r.isDemo ? <Badge variant="orange" label="Demo" /> : null}
                              </HStack>
                            </VStack>
                          </TableCell>
                          <TableCell>{r.dept ?? r.deptName}</TableCell>
                          <TableCell>{r.block}</TableCell>
                          <TableCell>
                            <Text hasTabularNumbers>{formatINRCompact(r.cost)}</Text>
                          </TableCell>
                          <TableCell>{r.reviewerName ?? <Text type="supporting">Unassigned</Text>}</TableCell>
                          <TableCell>{formatDate(r.since ?? r.updatedAt)}</TableCell>
                          <TableCell>
                            <Badge variant={late ? 'error' : near ? 'warning' : 'success'} label={`${days} d${late ? ' · past target' : ''}`} />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </VStack>
          </Card>
        );
      })}
    </VStack>
  );
}
