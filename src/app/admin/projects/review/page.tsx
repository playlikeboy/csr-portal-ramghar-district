import type {Metadata} from 'next';
import Link from 'next/link';
import {and, desc, eq, inArray, isNull, sql} from 'drizzle-orm';
import {alias} from 'drizzle-orm/pg-core';
import {EmptyStateCard, KpiTile, PageHeader, SurfaceCard, ToneChip} from '@/components/ui/common';
import {SimpleCell, SimpleRow} from '@/components/ui/simple-table';
import {PagedTable} from '@/components/ui/list-pagination';
import {SECTOR_META, formatDate, formatINRCompact} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import type {ProjectStatus} from '@/server/db/schema';
import {STATUS_META} from '@/server/workflow';

export const metadata: Metadata = {title: 'Review queue'};

const STAGES: Array<{status: ProjectStatus; title: string; who: string; slaDays: number}> = [
  {status: 'SUBMITTED', title: 'Submitted — to be picked up', who: 'District nodal officer assigns a reviewer or starts review', slaDays: 3},
  {status: 'UNDER_REVIEW', title: 'Under review', who: 'Department reviewer and nodal officer verify the proposal', slaDays: 10},
  {status: 'CHANGES_REQUESTED', title: 'Returned for changes', who: 'Originating department revises and resubmits', slaDays: 14},
  {status: 'RECOMMENDED', title: 'Awaiting competent-authority decision', who: 'Deputy Commissioner or delegated authority', slaDays: 7},
  {status: 'APPROVED_FOR_LISTING', title: 'Approved — ready to publish', who: 'Nodal officer publishes the listing', slaDays: 5},
];

function getQueueTiming(rows: Array<{since: Date | null; updatedAt: Date; status: ProjectStatus}>) {
  const now = Date.now();
  const age = (r: {since: Date | null; updatedAt: Date}) => Math.max(0, Math.floor((now - new Date(r.since ?? r.updatedAt).getTime()) / 86400000));
  const overdue = rows.filter((r) => age(r) > (STAGES.find((s) => s.status === r.status)?.slaDays ?? 99)).length;
  return {age, overdue};
}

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

  const {age, overdue} = getQueueTiming(rows);

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        title="Review queue"
        description="Proposals waiting on someone, grouped by stage and oldest first. Days in stage are counted from the last status change."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Projects', href: '/admin/projects'}, {label: 'Review queue'}]}
      />

      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {STAGES.map((s) => (
          <KpiTile
            key={s.status}
            label={STATUS_META[s.status].label}
            value={rows.filter((r) => r.status === s.status).length}
            definition={`Target: ${s.slaDays} days in stage`}
          />
        ))}
        <KpiTile label="Past target" value={overdue} definition="Items older than their stage target" />
      </div>

      {STAGES.map((s) => {
        const items = rows.filter((r) => r.status === s.status).sort((a, b) => age(b) - age(a));
        return (
          <SurfaceCard
            key={s.status}
            className="min-w-0 overflow-hidden"
            title={
              <span className="inline-flex min-w-0 flex-wrap items-center gap-2">
                <span className="min-w-0 break-words">{s.title}</span>
                <ToneChip tone="neutral" label={String(items.length)} />
              </span>
            }
            subtitle={`${s.who}. Target ${s.slaDays} days.`}
            action={
              <Link href={`/admin/projects?status=${s.status}`} className="whitespace-nowrap text-body-2-medium text-text-brand hover:underline">
                Open in project bank →
              </Link>
            }
          >
            {items.length === 0 ? (
              <EmptyStateCard title="Nothing waiting at this stage" />
            ) : (
              <div className="min-w-0 overflow-x-auto">
              <PagedTable headers={['Project', 'Department', 'Block', 'Est. cost', 'Reviewer', 'In stage since', 'Age']} pageSize={10}>
                {items.map((r) => {
                  const days = age(r);
                  const late = days > s.slaDays;
                  const near = !late && days >= s.slaDays * 0.7;
                  return (
                    <SimpleRow key={r.id}>
                      <SimpleCell>
                        <div className="flex flex-col gap-0.5">
                          <Link href={`/admin/projects/${r.id}?tab=review`} className="text-body-medium text-text-brand hover:underline">
                            {r.title}
                          </Link>
                          <div className="flex flex-wrap items-center gap-1.5 text-caption-1-regular text-text-secondary">
                            <span>
                              {r.ref} · {SECTOR_META[r.sector].label}
                            </span>
                          </div>
                        </div>
                      </SimpleCell>
                      <SimpleCell>{r.dept ?? r.deptName}</SimpleCell>
                      <SimpleCell>{r.block}</SimpleCell>
                      <SimpleCell className="tabular-nums">{formatINRCompact(r.cost)}</SimpleCell>
                      <SimpleCell>{r.reviewerName ?? <span className="text-text-tertiary">Unassigned</span>}</SimpleCell>
                      <SimpleCell>{formatDate(r.since ?? r.updatedAt)}</SimpleCell>
                      <SimpleCell>
                        <ToneChip tone={late ? 'danger' : near ? 'warning' : 'success'} label={`${days} d${late ? ' · past target' : ''}`} />
                      </SimpleCell>
                    </SimpleRow>
                  );
                })}
              </PagedTable>
              </div>
            )}
          </SurfaceCard>
        );
      })}
    </div>
  );
}
