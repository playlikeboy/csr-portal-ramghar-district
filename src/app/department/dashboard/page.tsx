import Link from 'next/link';
import {DrillBarChart, DrillDonut} from '@/components/admin/charts';
import {ButtonLink} from '@/components/base/buttons/button';
import {DemoTag, EmptyStateCard, PageHeader, ProjectStatusBadge, SurfaceCard, ToneChip} from '@/components/ui/common';
import {SECTOR_META, formatDate, formatDateTime, formatINRCompact} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {can} from '@/server/rbac';
import {deptDashboard, getDepartment} from '@/server/services/department';
import {STATUS_META} from '@/server/workflow';

export const metadata = {title: 'Department dashboard'};

const STAGE_TO_TAB: Record<string, string> = {
  Proposal: 'drafts',
  Verification: 'review',
  Approval: 'review',
  Listing: 'listed',
  Partnership: 'listed',
  Implementation: 'implementation',
  Impact: 'closed',
};

function KpiLink({label, value, href, hint}: {label: string; value: number | string; href: string; hint: string}) {
  return (
    <Link
      href={href}
      title={hint}
      className="flex min-w-0 flex-col gap-1 overflow-hidden rounded-none border border-border-button-default border-t-2 border-t-portal-panel-header bg-background-primary-default p-3.5 shadow-2xs transition-all duration-150 hover:-translate-y-0.5 hover:border-portal-active hover:border-t-portal-active hover:bg-background-secondary-hover hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring sm:p-4"
    >
      <span className="text-body-2-medium text-text-secondary">{label}</span>
      <span className="break-words font-mono text-title-3-semibold text-portal-kpi-accent tabular-nums sm:text-title-2-semibold xl:text-title-1-semibold">{value}</span>
      <span className="truncate text-caption-1-regular text-text-tertiary">{hint}</span>
    </Link>
  );
}

export default async function DepartmentDashboard() {
  const actor = await requirePageActor({workspace: 'department'});
  const [d, dept] = await Promise.all([deptDashboard(actor), actor.departmentId ? getDepartment(actor.departmentId) : null]);
  const isReviewer = can(actor.role, 'project.review_department');
  const hasDemo = d.returned.some((r) => r.isDemo);
  const firstName = actor.name.replace(/\s*\(Demo\)$/, '').split(' ')[0];

  return (
    <div className="mx-auto flex min-w-0 max-w-7xl flex-col gap-6 p-4 sm:p-6">
      <PageHeader
        dataTour="dash-header"
        title={`Hello, ${firstName}`}
        description={`${dept?.name ?? 'Your department'} · Your projects and tasks.`}
        actions={
          <div className="flex max-w-full flex-wrap gap-2">
            {can(actor.role, 'project.create') ? (
              <ButtonLink href="/department/projects/new" variant="primary">
                New proposal
              </ButtonLink>
            ) : null}
            {isReviewer ? (
              <ButtonLink href="/department/reviews" variant={can(actor.role, 'project.create') ? 'secondary' : 'primary'}>
                Open review queue
              </ButtonLink>
            ) : null}
            <ButtonLink href="/department/projects" variant="secondary">
              All projects
            </ButtonLink>
          </div>
        }
      />

      <div data-tour="dash-kpis" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiLink label="Drafts" value={d.kpis.drafts} href="/department/projects?status=DRAFT" hint="Not yet submitted" />
        <KpiLink label="Submitted" value={d.kpis.submitted} href="/department/projects?status=SUBMITTED" hint="Awaiting department review" />
        <KpiLink label="Under review" value={d.kpis.underReview} href="/department/projects?tab=review" hint="Department, district or authority" />
        <KpiLink label="Changes requested" value={d.kpis.changesRequested} href="/department/projects?status=CHANGES_REQUESTED" hint="Returned to you" />
        <KpiLink label="Approved & listed" value={d.kpis.approvedListed} href="/department/projects?tab=listed" hint="Open to CSR partners" />
        <KpiLink label="In implementation" value={d.kpis.implementation} href="/department/projects?tab=implementation" hint="Including delayed" />
        <KpiLink label="Delayed" value={d.kpis.delayed} href="/department/projects?status=DELAYED" hint="Needs attention" />
        <KpiLink label="Pipeline value" value={formatINRCompact(d.kpis.pipelineBudget)} href="/department/reports" hint="Estimated cost, excl. rejected/archived" />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <SurfaceCard title="Pipeline by stage" dataTour="dash-pipeline">
          <DrillBarChart
            label="Department projects by lifecycle stage"
            data={d.stageFunnel.map((s) => ({label: s.stage, value: s.n, href: `/department/projects?tab=${STAGE_TO_TAB[s.stage]}`}))}
            color="teal"
          />
        </SurfaceCard>
        <SurfaceCard title="Estimated cost by sector">
          {d.budgetBySector.length === 0 ? (
            <EmptyStateCard title="No proposals yet" />
          ) : (
            <DrillDonut
              label="Estimated cost by sector"
              data={d.budgetBySector.map((s) => ({
                label: SECTOR_META[s.sector].label,
                value: Number(s.budget),
                href: `/department/projects?sector=${s.sector}`,
                secondary: `${s.n} project${s.n === 1 ? '' : 's'}`,
              }))}
            />
          )}
        </SurfaceCard>
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-title-3-semibold text-text-primary">Needs attention</h2>
          {hasDemo ? <DemoTag compact /> : null}
        </div>
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
          <SurfaceCard
            title="Returned for changes"
            action={<ToneChip tone={d.returned.length ? 'warning' : 'neutral'} label={String(d.returned.length)} />}
          >
            {d.returned.length === 0 ? (
              <p className="text-body-2-regular text-text-secondary">Nothing returned. Well done.</p>
            ) : (
              <div className="flex flex-col divide-y divide-separator-border">
                {d.returned.map((r) => (
                  <Link key={r.id} href={`/department/projects/${r.id}`} className="flex flex-col gap-0.5 py-2.5 first:pt-0 last:pb-0 hover:opacity-90">
                    <span className="text-body-2-medium text-text-primary">{r.title}</span>
                    <span className="text-caption-1-regular text-text-secondary">
                      {r.referenceNumber} · returned {formatDate(r.updatedAt)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </SurfaceCard>

          <SurfaceCard
            title={isReviewer ? 'Awaiting your review' : 'Waiting on department review'}
            action={<ToneChip tone={d.reviewQueue.length ? 'info' : 'neutral'} label={String(d.reviewQueue.length)} />}
          >
            {d.reviewQueue.length === 0 ? (
              <p className="text-body-2-regular text-text-secondary">The review queue is empty.</p>
            ) : (
              <div className="flex flex-col divide-y divide-separator-border">
                {d.reviewQueue.map((r) => (
                  <Link
                    key={r.id}
                    href={`/department/projects/${r.id}${isReviewer ? '?view=review' : ''}`}
                    className="flex flex-col gap-0.5 py-2.5 first:pt-0 last:pb-0 hover:opacity-90"
                  >
                    <span className="text-body-2-medium text-text-primary">{r.title}</span>
                    <span className="text-caption-1-regular text-text-secondary">
                      {r.referenceNumber} · {STATUS_META[r.status].label}
                      {r.reviewerUserId === actor.id ? ' · assigned to you' : ''}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </SurfaceCard>

          <SurfaceCard
            title="Overdue milestones"
            action={<ToneChip tone={d.overdue.length ? 'danger' : 'neutral'} label={String(d.overdue.length)} />}
          >
            {d.overdue.length === 0 ? (
              <p className="text-body-2-regular text-text-secondary">No overdue milestones.</p>
            ) : (
              <div className="flex flex-col divide-y divide-separator-border">
                {d.overdue.map((m) => (
                  <Link
                    key={m.id}
                    href={`/department/projects/${m.projectId}?view=milestones`}
                    className="flex flex-col gap-0.5 py-2.5 first:pt-0 last:pb-0 hover:opacity-90"
                  >
                    <span className="text-body-2-medium text-text-primary">{m.title}</span>
                    <span className="text-caption-1-regular text-text-secondary">
                      {m.referenceNumber} · due {formatDate(m.dueDate)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </SurfaceCard>
        </div>
      </section>

      <SurfaceCard title="Recent decisions on your projects">
        {d.recent.length === 0 ? (
          <EmptyStateCard title="No decisions yet" description="Recommendations, approvals and returns will appear here." />
        ) : (
          <div className="flex flex-col divide-y divide-separator-border">
            {d.recent.map((r) => (
              <Link
                key={r.id}
                href={`/department/projects/${r.projectId}?view=history`}
                className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 hover:opacity-90"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-body-medium text-text-primary">{r.title}</span>
                  <ProjectStatusBadge status={r.toStatus} />
                </div>
                <span className="text-caption-1-regular text-text-secondary">
                  {r.referenceNumber} · {r.actorName ?? 'System'} · {formatDateTime(r.createdAt)}
                  {r.reference ? ` · Ref ${r.reference}` : ''}
                  {r.reason ? ` — ${r.reason}` : ''}
                </span>
              </Link>
            ))}
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}
