import Link from 'next/link';
import {LinkTabs} from '@/components/department/url-tabs-pagination';
import {ProgressReviewButtons} from '@/components/monitoring/review-actions';
import {DemoTag, EmptyStateCard, KpiTile, PageHeader, ProjectStatusBadge, SurfaceCard, ToneChip} from '@/components/ui/common';
import {ProgressBar} from '@/components/ui/progress';
import {SimpleCell, SimpleRow} from '@/components/ui/simple-table';
import {ClientPagedNodes, PagedTable} from '@/components/ui/list-pagination';
import {MILESTONE_LABEL, formatDate, formatDateTime} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {can} from '@/server/rbac';
import {deptMonitoring} from '@/server/services/department';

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
    <div className="mx-auto flex max-w-7xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader
        title="Monitoring"
        description="Milestones and progress reports for your department's projects in partnership or implementation."
        breadcrumbs={[{label: 'Department', href: '/department/dashboard'}, {label: 'Monitoring'}]}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile label="Projects monitored" value={projects.length} definition="Partnership formalized, implementation, delayed or completed" />
        <KpiTile label="Overdue milestones" value={overdue.length} definition="Past due date and not completed" />
        <KpiTile label="Due in 30 days" value={dueSoon.length} definition="Open milestones due within 30 days" />
        <KpiTile label="Progress reports to review" value={pending.length} definition="Submitted or flagged updates from implementing agencies" />
      </div>

      {projects.length === 0 ? (
        <EmptyStateCard title="No projects under monitoring yet" description="Projects appear here once a CSR partnership is formalized." />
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
            <SurfaceCard padding="none">
              {shown.length === 0 ? (
                <div className="p-4">
                  <EmptyStateCard title="Nothing here" description="No milestones in this view." />
                </div>
              ) : (
                <PagedTable headers={['Milestone', 'Project', 'Due', 'Status', 'Progress']} pageSize={20}>
                  {shown.map((m) => {
                    const p = pById.get(m.projectId);
                    const late = m.status !== 'COMPLETED' && m.dueDate < t;
                    return (
                      <SimpleRow key={m.id}>
                        <SimpleCell>
                          <div className="flex flex-col gap-0.5">
                            <Link href={`/department/projects/${m.projectId}?view=milestones`} className="text-body-medium text-text-brand hover:underline">
                              {m.title}
                            </Link>
                            {m.deliverable ? <span className="text-caption-1-regular text-text-secondary">{m.deliverable}</span> : null}
                          </div>
                        </SimpleCell>
                        <SimpleCell>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-body-2-regular text-text-primary">{p?.referenceNumber}</span>
                            <DemoTag isDemo={p?.isDemo} compact />
                          </div>
                        </SimpleCell>
                        <SimpleCell>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="tabular-nums">{formatDate(m.dueDate)}</span>
                            {late ? <ToneChip tone="danger" label="Overdue" /> : null}
                          </div>
                        </SimpleCell>
                        <SimpleCell>
                          <ToneChip tone={MILESTONE_LABEL[m.status].tone} label={MILESTONE_LABEL[m.status].label} />
                        </SimpleCell>
                        <SimpleCell>
                          <div className="flex min-w-28 items-center gap-2">
                            <div className="flex-1">
                              <ProgressBar value={m.progressPercent} label={`${m.title} progress`} />
                            </div>
                            <span className="text-caption-1-medium text-text-primary tabular-nums">{m.progressPercent}%</span>
                          </div>
                        </SimpleCell>
                      </SimpleRow>
                    );
                  })}
                </PagedTable>
              )}
            </SurfaceCard>
          ) : (
            <div className="flex flex-col gap-3">
              {!canReview && pending.length ? (
                <p className="text-body-2-regular text-text-secondary">Your department reviewer accepts or returns these reports.</p>
              ) : null}
              {updates.length === 0 ? (
                <EmptyStateCard title="No progress reports yet" description="Implementing agencies submit periodic progress here." />
              ) : (
                <ClientPagedNodes pageSize={10} className="flex flex-col gap-3">
                {updates.map((u) => {
                  const p = pById.get(u.projectId);
                  return (
                    <SurfaceCard key={u.id}>
                      <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-body-medium text-text-primary">{`${formatDate(u.periodStart)} – ${formatDate(u.periodEnd)}`}</h3>
                            <ToneChip
                              tone={u.status === 'ACCEPTED' ? 'success' : u.status === 'SUBMITTED' ? 'info' : 'warning'}
                              label={u.status.charAt(0) + u.status.slice(1).toLowerCase()}
                            />
                            <DemoTag isDemo={p?.isDemo} compact />
                          </div>
                          <Link href={`/department/projects/${u.projectId}`} className="text-body-2-medium text-text-brand hover:underline">
                            {p?.referenceNumber ?? 'Project'}
                          </Link>
                        </div>
                        <span className="text-caption-1-regular text-text-secondary">
                          {`${u.orgName ?? 'Implementing agency'} · submitted ${formatDateTime(u.createdAt)}${u.physicalProgressValue != null ? ` · ${u.physicalProgressValue} ${u.physicalProgressUnit ?? ''}` : ''}`}
                        </span>
                        <p className="text-body-2-regular text-text-primary">{u.narrative}</p>
                        {canReview && (u.status === 'SUBMITTED' || u.status === 'FLAGGED') ? (
                          <ProgressReviewButtons
                            updateId={u.id}
                            context={`${p?.referenceNumber ?? ''} · ${formatDate(u.periodStart)} – ${formatDate(u.periodEnd)}`}
                          />
                        ) : null}
                      </div>
                    </SurfaceCard>
                  );
                })}
                </ClientPagedNodes>
              )}
            </div>
          )}

          <SurfaceCard title="Projects under monitoring">
            <ClientPagedNodes pageSize={12} className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center gap-2">
                  <Link href={`/department/projects/${p.id}?view=milestones`} className="text-body-2-medium text-text-brand hover:underline">
                    {p.title}
                  </Link>
                  <ProjectStatusBadge status={p.status} />
                </div>
              ))}
            </ClientPagedNodes>
          </SurfaceCard>
        </>
      )}
    </div>
  );
}
