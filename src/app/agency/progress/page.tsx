import type {Metadata} from 'next';
import {ButtonLink} from '@/components/base/buttons/button';
import {ProgressForm} from '@/components/partner-workspace/report-forms';
import {PageHeader, SurfaceCard, ToneChip} from '@/components/ui/common';
import {ClientPagedNodes} from '@/components/ui/list-pagination';
import {formatDate} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {partnerMonitoring} from '@/server/services/partner';

export const metadata: Metadata = {title: 'Progress reporting'};
const REPORTABLE = ['PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION', 'DELAYED', 'COMPLETED'];
const STATUS_TONE = {SUBMITTED: 'info', ACCEPTED: 'success', RETURNED: 'warning', FLAGGED: 'danger'} as const;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requirePageActor({workspace: 'agency', permission: 'progress.submit', next: '/agency/progress'});
  const sp = await searchParams;
  const {org, projects} = await partnerMonitoring(actor);
  const reportable = projects.filter((p) => REPORTABLE.includes(p.status) && !p.isFrozen);
  const mine = projects.flatMap((p) => p.updates.filter((u) => u.organizationId === org.id).map((u) => ({...u, projectTitle: p.title})));
  const replaceId = typeof sp.replace === 'string' ? sp.replace : null;
  const toReplace = replaceId ? mine.find((u) => u.id === replaceId && (u.status === 'RETURNED' || u.status === 'FLAGGED')) : null;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader
        title="Progress reporting"
        description="Report what was done in each period against milestones. The department and District CSR Cell review every report; accepted reports appear to the CSR funder."
      />
      <ProgressForm
        key={toReplace?.id ?? 'new'}
        projects={reportable.map((p) => ({
          id: p.id,
          title: p.title,
          referenceNumber: p.referenceNumber,
          milestones: p.milestones.map((m) => ({id: m.id, title: m.title, progressPercent: m.progressPercent, status: m.status})),
        }))}
        replaces={
          toReplace
            ? {
                id: toReplace.id,
                projectId: toReplace.projectId,
                milestoneId: toReplace.milestoneId,
                narrative: toReplace.narrative,
                periodStart: toReplace.periodStart,
                periodEnd: toReplace.periodEnd,
                reviewComment: toReplace.reviewComment,
              }
            : null
        }
      />
      <SurfaceCard title="Your submitted reports">
        {mine.length === 0 ? (
          <p className="text-body-2-regular text-text-secondary">No reports submitted yet.</p>
        ) : (
          <ClientPagedNodes pageSize={10} className="flex flex-col divide-y divide-separator-border">
            {mine.map((u) => (
              <div key={u.id} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1">
                  <p className="text-body-medium text-text-primary">
                    {u.projectTitle} · {formatDate(u.periodStart)} – {formatDate(u.periodEnd)}
                  </p>
                  <p className="text-body-2-regular text-text-secondary">
                    {u.reviewComment ? `Reviewer: ${u.reviewComment}` : u.narrative}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <ToneChip tone={STATUS_TONE[u.status]} label={u.status.charAt(0) + u.status.slice(1).toLowerCase()} />
                  {u.status === 'RETURNED' || u.status === 'FLAGGED' ? (
                    <ButtonLink size="small" variant="secondary" href={`/agency/progress?replace=${u.id}`}>
                      Correct
                    </ButtonLink>
                  ) : null}
                </div>
              </div>
            ))}
          </ClientPagedNodes>
        )}
      </SurfaceCard>
    </div>
  );
}
