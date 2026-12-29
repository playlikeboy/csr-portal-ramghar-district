import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {DocumentList} from '@/components/documents/document-list';
import {MilestoneManager} from '@/components/monitoring/milestone-manager';
import {PartnershipStatusControl} from '@/components/partners/partnership-form';
import {PartnershipRecordActions} from '@/components/partners/partnership-record-form';
import {AlertBanner, DemoTag, MetadataGrid, PageHeader, ProjectStatusBadge, SurfaceCard, ToneChip} from '@/components/ui/common';
import {formatDate, formatINR} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {can} from '@/server/rbac';
import {getFreeze} from '@/server/services/freeze';
import {listProjectDocuments} from '@/server/services/documents';
import {getPartnershipDetail, listActiveOrganizations} from '@/server/services/partnerships';

export const metadata: Metadata = {title: 'Partnership'};

const TONE = {DRAFT: 'neutral', ACTIVE: 'success', COMPLETED: 'info', TERMINATED: 'danger'} as const;
const SCHEDULE: Record<string, string> = {MONTHLY: 'Monthly', QUARTERLY: 'Quarterly', HALF_YEARLY: 'Half-yearly', ANNUAL: 'Annual'};

export default async function PartnershipDetailPage({params}: {params: Promise<{id: string}>}) {
  const actor = await requirePageActor({workspace: 'admin', permission: 'partnership.view_all'});
  const {id} = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const p = await getPartnershipDetail(id);
  if (!p) notFound();
  const docs = (await listProjectDocuments(actor, p.projectId)).filter((d) => d.documentType === 'MOU' || d.documentType === 'APPROVAL_ORDER');
  const isFrozen = (await getFreeze('project', p.projectId)) !== null;
  const canManage = can(actor.role, 'partnership.manage') && !isFrozen;
  const organizations = canManage ? await listActiveOrganizations() : [];
  /** Everyone who can be chosen, plus the present parties, who may have left the list since. */
  const partyOptions = (role: string, isAllowed: (kind: string) => boolean) => [
    ...new Map([
      ...organizations.filter((o) => isAllowed(o.kind)).map((o) => [o.id, o.name] as const),
      ...p.parties.filter((x) => x.partyRole === role).map((x) => [x.orgId, x.orgName] as const),
    ]),
  ].map(([value, label]) => ({value, label}));
  const idsOf = (role: string) => p.parties.filter((x) => x.partyRole === role).map((x) => x.orgId);
  const agencies = p.parties.filter((x) => x.partyRole === 'IMPLEMENTING_AGENCY').map((x) => ({id: x.orgId, name: x.orgName}));

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        title={p.agreementReference}
        description={`${p.projectRef} · ${p.projectTitle}`}
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Partnerships', href: '/admin/partnerships'}, {label: p.agreementReference}]}
        eyebrow={
          <div className="flex flex-wrap items-center gap-1.5">
            <ToneChip tone={TONE[p.status]} label={p.status.toLowerCase()} />
            {p.isDemo ? <DemoTag /> : null}
          </div>
        }
        actions={
          canManage ? (
            <PartnershipRecordActions
              partnership={{
                id: p.id,
                agreementReference: p.agreementReference,
                effectiveDate: p.effectiveDate,
                endDate: p.endDate,
                responsibilities: p.responsibilities ?? null,
                reportingSchedule: p.reportingSchedule,
                funderIds: idsOf('CSR_FUNDER'),
                agencyIds: idsOf('IMPLEMENTING_AGENCY'),
                updatedAt: p.updatedAt,
              }}
              funders={partyOptions('CSR_FUNDER', (kind) => kind === 'CORPORATE')}
              agencies={partyOptions('IMPLEMENTING_AGENCY', (kind) => kind === 'IMPLEMENTING_AGENCY')}
            />
          ) : undefined
        }
      />

      <AlertBanner
        tone="info"
        title="Record of an agreement, not a transaction"
        description="The portal does not receive, hold or disburse CSR funds. Companies remain responsible for their own statutory CSR compliance."
      />

      <div className="grid min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
          <SurfaceCard title="Agreement">
            <div className="flex min-w-0 flex-col gap-4">
              <MetadataGrid
                className="w-full min-w-0 [&_dd]:min-w-0 [&_dd]:break-words"
                items={[
                  {
                    label: 'Project',
                    value: (
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={`/admin/projects/${p.projectId}`} className="text-text-brand hover:underline">
                          {p.projectRef}
                        </Link>
                        <ProjectStatusBadge status={p.projectStatus} />
                      </div>
                    ),
                  },
                  {label: 'Block', value: p.blockName},
                  {label: 'Effective', value: formatDate(p.effectiveDate)},
                  {label: 'Ends', value: p.endDate ? formatDate(p.endDate) : 'Open-ended'},
                  {label: 'Reporting', value: SCHEDULE[p.reportingSchedule ?? ''] ?? '—'},
                  {label: 'Documented CSR commitment', value: p.documentedCommitment ? formatINR(p.documentedCommitment) : '—'},
                  {label: 'Recorded by', value: p.recordedByName ?? '—'},
                  {
                    label: 'Originating interest',
                    value: p.interestId ? (
                      <Link href={`/admin/partner-interests/${p.interestId}`} className="text-text-brand hover:underline">
                        View interest
                      </Link>
                    ) : (
                      'Direct record'
                    ),
                  },
                ]}
              />
              {p.responsibilities ? (
                <div className="flex flex-col gap-1">
                  <span className="text-body-2-medium text-text-primary">Responsibilities</span>
                  <p className="whitespace-pre-line text-body-2-regular text-text-secondary">{p.responsibilities}</p>
                </div>
              ) : null}
            </div>
          </SurfaceCard>

          <SurfaceCard title="Milestones" className="min-w-0 overflow-x-auto">
            <MilestoneManager
              projectId={p.projectId}
              canManage={can(actor.role, 'milestone.manage') && !isFrozen}
              organizations={agencies}
              milestones={p.milestones.map((m) => ({
                id: m.id,
                title: m.title,
                deliverable: m.deliverable,
                dueDate: m.dueDate,
                status: m.status,
                progressPercent: m.progressPercent,
                ownerOrganizationId: m.ownerOrganizationId,
              }))}
            />
          </SurfaceCard>

          <SurfaceCard title="Agreement documents">
            <div className="flex flex-col gap-3">
              <DocumentList documents={docs} emptyText="No MoU or approval order uploaded on the project" />
              <p className="text-caption-1-regular text-text-secondary">
                Upload the signed MoU from the{' '}
                <Link href={`/admin/projects/${p.projectId}`} className="text-text-brand hover:underline">
                  project page
                </Link>
                .
              </p>
            </div>
          </SurfaceCard>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <SurfaceCard title="Parties">
            <div className="flex flex-col gap-3">
              <div className="flex flex-col divide-y divide-separator-border">
                {p.parties.map((x) => (
                  <div key={x.orgId + x.partyRole} className="flex flex-col gap-0.5 py-2 first:pt-0 last:pb-0">
                    <Link href={`/admin/organizations/${x.orgId}`} className="text-body-medium text-text-brand hover:underline">
                      {x.orgName}
                    </Link>
                    <span className="text-caption-1-regular text-text-secondary">
                      {x.partyRole === 'CSR_FUNDER' ? 'CSR funder' : 'Implementing agency'}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-caption-1-regular text-text-secondary">
                District CSR Cell, Ramgarh — coordination and monitoring
              </p>
            </div>
          </SurfaceCard>

          {canManage ? (
            <SurfaceCard title="Record status">
              <PartnershipStatusControl partnershipId={p.id} current={p.status} />
            </SurfaceCard>
          ) : null}
        </div>
      </div>
    </div>
  );
}
