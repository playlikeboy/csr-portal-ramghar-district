import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {ButtonLink} from '@/components/base/buttons/button';
import {InterestRecordActions} from '@/components/partners/interest-record-form';
import {AssignFollowUp, InterestStatusControl, LogActivity} from '@/components/partners/interest-actions';
import {DemoTag, EmptyStateCard, MetadataGrid, PageHeader, ProjectStatusBadge, SurfaceCard, ToneChip} from '@/components/ui/common';
import {ClientPagedNodes} from '@/components/ui/list-pagination';
import {INTEREST_LABEL, SECTOR_META, VERIFICATION_LABEL, formatDate, formatINR} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import type {Sector} from '@/server/db/schema';
import {can} from '@/server/rbac';
import {getFreeze} from '@/server/services/freeze';
import {getInterestDetail, listFollowUpOfficers, nextInterestStatuses, toEditableInterest} from '@/server/services/partnerships';

export const metadata: Metadata = {title: 'Partner interest'};

const ACTIVITY_LABEL: Record<string, string> = {
  MEETING: 'Meeting',
  CALL: 'Call',
  NOTE: 'Note',
  SITE_VISIT: 'Site visit',
  STATUS: 'Status change',
};

export default async function InterestDetailPage({params}: {params: Promise<{id: string}>}) {
  const actor = await requirePageActor({workspace: 'admin', permission: 'interest.view_all'});
  const {id} = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const i = await getInterestDetail(id);
  if (!i) notFound();
  const canManage = can(actor.role, 'interest.manage') && !(await getFreeze('project', i.projectId));
  const officers = canManage ? await listFollowUpOfficers() : [];
  const v = VERIFICATION_LABEL[i.organizationVerification];
  const isOpen = i.status !== 'CONVERTED' && i.status !== 'CLOSED';

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        title={`${i.organizationName} → ${i.projectRef}`}
        description={i.projectTitle}
        breadcrumbs={[
          {label: 'Command centre', href: '/admin/dashboard'},
          {label: 'Partner interests', href: '/admin/partner-interests'},
          {label: i.organizationName},
        ]}
        eyebrow={
          <div className="flex flex-wrap items-center gap-1.5">
            <ToneChip
              tone={i.status === 'CONVERTED' ? 'success' : i.status === 'CLOSED' ? 'neutral' : 'info'}
              label={INTEREST_LABEL[i.status]}
            />
            {i.isDemo ? <DemoTag /> : null}
          </div>
        }
        actions={
          canManage ? (
            <div className="flex max-w-full flex-wrap gap-2">
              <InterestRecordActions interest={toEditableInterest(i)} />
              {isOpen && can(actor.role, 'partnership.manage') ? (
                <ButtonLink variant="primary" size="small" href={`/admin/partnerships/new?interest=${i.id}&project=${i.projectId}&org=${i.organizationId}`}>
                  Record partnership
                </ButtonLink>
              ) : null}
            </div>
          ) : undefined
        }
      />

      <div className="grid min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
          <SurfaceCard title="Interest">
            <div className="flex min-w-0 flex-col gap-4">
              <MetadataGrid
                className="w-full min-w-0 [&_dd]:min-w-0 [&_dd]:break-words"
                items={[
                  {
                    label: 'Company',
                    value: (
                      <div className="flex flex-col items-start gap-1">
                        <Link href={`/admin/corporates/${i.organizationId}`} className="text-text-brand hover:underline">
                          {i.organizationName}
                        </Link>
                        <ToneChip tone={v.tone} label={v.label} />
                      </div>
                    ),
                  },
                  {
                    label: 'Project',
                    value: (
                      <div className="flex flex-col items-start gap-1">
                        <Link href={`/admin/projects/${i.projectId}`} className="text-text-brand hover:underline">
                          {i.projectRef}
                        </Link>
                        <ProjectStatusBadge status={i.projectStatus} />
                      </div>
                    ),
                  },
                  {label: 'Sector / block', value: `${SECTOR_META[i.sector as Sector]?.label ?? i.sector} · ${i.blockName}`},
                  {
                    label: 'Scope',
                    value: i.interestScope === 'FULL' ? 'Full project' : i.interestScope === 'PARTIAL' ? 'Part of project' : i.interestScope,
                  },
                  {label: 'Indicative amount', value: formatINR(i.indicativeAmount)},
                  {label: 'Received', value: formatDate(i.createdAt)},
                  {
                    label: 'Company contact',
                    value: i.contactName ? `${i.contactName}${i.contactDesignation ? `, ${i.contactDesignation}` : ''}` : '—',
                  },
                  {label: 'Contact email', value: i.contactEmail ?? '—'},
                ]}
              />
              {i.proposedSupport ? (
                <div className="flex flex-col gap-1">
                  <span className="text-body-2-medium text-text-primary">Proposed support</span>
                  <p className="text-body-2-regular text-text-secondary">{i.proposedSupport}</p>
                </div>
              ) : null}
              <p className="text-caption-1-regular text-text-secondary">
                An expression of interest is not a commitment. The indicative amount is shown for follow-up planning only.
              </p>
            </div>
          </SurfaceCard>

          <SurfaceCard title="Follow-up log">
            {i.activities.length === 0 ? (
              <EmptyStateCard title="No activity yet" description="Log the first call or meeting to start the follow-up trail." />
            ) : (
              <ClientPagedNodes pageSize={10} className="flex flex-col divide-y divide-separator-border">
                {i.activities.map((a) => (
                  <div key={a.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <ToneChip tone="neutral" label={ACTIVITY_LABEL[a.activityType] ?? a.activityType} />
                      <span className="text-body-2-medium text-text-primary">{formatDate(a.occurredOn)}</span>
                      <span className="text-caption-1-regular text-text-secondary">by {a.actorName ?? 'System'}</span>
                    </div>
                    <p className="text-body-2-regular text-text-primary">{a.summary}</p>
                    {a.participants ? <span className="text-caption-1-regular text-text-secondary">Participants: {a.participants}</span> : null}
                    {a.nextAction ? <span className="text-caption-1-regular text-text-secondary">Next: {a.nextAction}</span> : null}
                  </div>
                ))}
              </ClientPagedNodes>
            )}
          </SurfaceCard>

          {canManage && isOpen ? <LogActivity interestId={i.id} /> : null}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <SurfaceCard title="Next action">
            <div className="flex flex-col gap-1">
              <p className="text-body-medium text-text-primary">{i.nextAction ?? 'Not set'}</p>
              {i.nextActionDue ? <span className="text-body-2-regular text-text-secondary">Due {formatDate(i.nextActionDue)}</span> : null}
              <span className="text-caption-1-regular text-text-secondary">Owner: {i.assignedName ?? 'Unassigned'}</span>
            </div>
          </SurfaceCard>

          {canManage && isOpen ? <AssignFollowUp interestId={i.id} officers={officers} currentId={i.assignedUserId} /> : null}

          {canManage ? (
            <SurfaceCard title="Stage">
              <div className="flex flex-col gap-3">
                <InterestStatusControl interestId={i.id} current={i.status} next={nextInterestStatuses(i.status)} />
                {isOpen ? (
                  <p className="text-caption-1-regular text-text-secondary">
                    To mark this interest converted, record the partnership agreement. Conversion happens automatically.
                  </p>
                ) : null}
              </div>
            </SurfaceCard>
          ) : null}

          {i.partnerships.length ? (
            <SurfaceCard title="Partnership records">
              <div className="flex flex-col gap-2">
                {i.partnerships.map((p) => (
                  <div key={p.id} className="flex min-w-0 flex-wrap items-center gap-2">
                    <Link href={`/admin/partnerships/${p.id}`} className="text-body-2-medium text-text-brand hover:underline">
                      {p.agreementReference}
                    </Link>
                    <ToneChip tone="neutral" label={p.status.toLowerCase()} />
                  </div>
                ))}
              </div>
            </SurfaceCard>
          ) : null}
        </div>
      </div>
    </div>
  );
}
