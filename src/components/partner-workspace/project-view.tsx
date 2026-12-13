import 'server-only';
import {notFound} from 'next/navigation';
import {ButtonLink} from '@/components/base/buttons/button';
import {DocumentList} from '@/components/documents/document-list';
import {AlertBanner, DemoTag, MetadataGrid, PageHeader, ProjectStatusBadge, SurfaceCard, ToneChip} from '@/components/ui/common';
import {ProgressBar} from '@/components/ui/progress';
import {LifecycleStepper} from '@/components/workflow/history';
import {INTEREST_LABEL, MILESTONE_LABEL, READINESS_LABEL, SECTOR_META, formatDate, formatINR, formatNumber} from '@/lib/format';
import type {Actor} from '@/server/authz';
import {getPartnerProject, listOrgMembers} from '@/server/services/partner';
import {BookmarkButton} from './bookmark-button';
import {ExpressInterest} from './express-interest';

const OPEN = ['PUBLISHED', 'INTEREST_RECEIVED', 'PARTNERSHIP_IN_PROGRESS'];

/** Partner-facing project detail (corporate and agency). Restricted fields and sensitive coordinates are never shown. */
export async function PartnerProjectView({
  actor,
  projectId,
  basePath,
  listLabel,
}: {
  actor: Actor;
  projectId: string;
  basePath: string;
  listLabel: string;
}) {
  const data = await getPartnerProject(actor, projectId);
  if (!data) notFound();
  const {project: p, org} = data;
  const members = await listOrgMembers(actor);
  const contacts = members.filter((m) => m.isActive && (m.isAuthorizedContact || m.userId === actor.id));
  const openInterest = data.ownInterests.find((i) => ['NEW', 'ACKNOWLEDGED', 'MEETING_SCHEDULED', 'DUE_DILIGENCE'].includes(i.status));
  const blockedReason =
    org.verificationStatus !== 'VERIFIED'
      ? 'Your organization must be verified by the District CSR Cell before expressing interest.'
      : !OPEN.includes(p.status)
        ? 'This project is not currently seeking partners.'
        : openInterest
          ? 'You already have an open expression of interest for this project.'
          : null;
  const isAgency = actor.role === 'IMPLEMENTING_AGENCY_USER';
  const avgProgress = data.milestones.length ? Math.round(data.milestones.reduce((s, m) => s + m.progressPercent, 0) / data.milestones.length) : null;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader
        breadcrumbs={[{label: listLabel, href: basePath}, {label: p.referenceNumber}]}
        title={p.title}
        eyebrow={
          <div className="flex flex-wrap items-center gap-1.5">
            <ToneChip tone={SECTOR_META[p.sector].color} label={SECTOR_META[p.sector].label} />
            <ProjectStatusBadge status={p.status} />
            <ToneChip tone="neutral" label={READINESS_LABEL[p.readinessStatus] ?? p.readinessStatus} />
            {data.isPartner ? <ToneChip tone="cyan" label="Your organization is a partner" /> : null}
            <DemoTag isDemo={p.isDemo} />
          </div>
        }
        description={`${p.referenceNumber} · ${p.village ? `${p.village}, ` : ''}${p.panchayat ? `${p.panchayat} panchayat, ` : ''}${data.blockName} block · ${data.departmentName}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <BookmarkButton projectId={p.id} isSaved={data.isBookmarked} size="medium" />
            <ExpressInterest
              projectId={p.id}
              projectTitle={p.title}
              contacts={contacts.map((c) => ({id: c.userId, name: c.name, designation: c.designation}))}
              defaultContactId={actor.id}
              blockedReason={blockedReason}
              isPartnerAgency={isAgency}
            />
          </div>
        }
      />

      <LifecycleStepper status={p.status} />

      {data.ownInterests.length > 0 ? (
        <AlertBanner
          tone="info"
          title={`Your organization’s interest: ${INTEREST_LABEL[data.ownInterests[0].status] ?? data.ownInterests[0].status}`}
          description={
            data.ownInterests[0].nextAction
              ? `Next step: ${data.ownInterests[0].nextAction}${data.ownInterests[0].nextActionDue ? ` (by ${formatDate(data.ownInterests[0].nextActionDue)})` : ''}`
              : 'Track follow-ups under “Our interests”.'
          }
          action={
            <ButtonLink size="small" variant="secondary" href={isAgency ? '/agency/discover' : '/corporate/interests'}>
              Open
            </ButtonLink>
          }
        />
      ) : null}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <SurfaceCard title="The need">
            <div className="flex flex-col gap-3">
              <p className="text-body-regular text-text-primary">{p.needStatement}</p>
              {p.objectives ? (
                <div className="flex flex-col gap-1">
                  <h3 className="text-body-medium text-text-primary">Objectives</h3>
                  <p className="text-body-regular text-text-secondary">{p.objectives}</p>
                </div>
              ) : null}
              {p.proposedIntervention ? (
                <div className="flex flex-col gap-1">
                  <h3 className="text-body-medium text-text-primary">Proposed intervention</h3>
                  <p className="text-body-regular text-text-secondary">{p.proposedIntervention}</p>
                </div>
              ) : null}
              {p.description ? <p className="text-body-2-regular text-text-secondary">{p.description}</p> : null}
            </div>
          </SurfaceCard>

          <SurfaceCard title="Outputs, outcomes and sustainability">
            <MetadataGrid
              items={[
                {label: 'Expected outputs', value: p.expectedOutputs ?? '—'},
                {label: 'Expected outcomes', value: p.expectedOutcomes ?? '—'},
                {label: 'Operation & maintenance', value: p.operationMaintenancePlan ?? '—'},
                {label: 'Environmental considerations', value: p.environmentalConsiderations ?? '—'},
                {label: 'Scheme convergence', value: p.schemeConvergence ?? '—'},
              ]}
            />
          </SurfaceCard>

          {data.milestones.length > 0 ? (
            <SurfaceCard
              title="Milestones"
              action={avgProgress !== null ? <span className="text-body-2-regular text-text-secondary">Average completion {avgProgress}%</span> : undefined}
            >
              <div className="flex flex-col divide-y divide-separator-border">
                {data.milestones.map((m) => (
                  <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                    <div>
                      <p className="text-body-medium text-text-primary">{m.title}</p>
                      <p className="text-caption-1-regular text-text-secondary">
                        Due {formatDate(m.dueDate)}
                        {m.deliverable ? ` · ${m.deliverable}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-body-2-medium text-text-primary tabular-nums">{m.progressPercent}%</span>
                      <ToneChip tone={MILESTONE_LABEL[m.status].tone} label={MILESTONE_LABEL[m.status].label} />
                    </div>
                  </div>
                ))}
              </div>
            </SurfaceCard>
          ) : null}

          <SurfaceCard title="Documents" subtitle="Public documents and, for partners, internal project documents. Downloads are logged.">
            <DocumentList
              documents={data.documents.map((d) => ({
                id: d.id,
                title: d.title,
                documentType: d.documentType,
                classification: d.classification,
                fileName: d.fileName,
                sizeBytes: d.sizeBytes,
                version: d.version,
                createdAt: d.createdAt,
                isDemo: d.isDemo,
              }))}
              emptyText="No documents are available to your organization yet. Ask the District CSR Cell for the DPR during follow-up."
            />
          </SurfaceCard>
        </div>

        <div className="flex flex-col gap-4">
          <SurfaceCard title="At a glance">
            <MetadataGrid
              className="!grid-cols-1"
              items={[
                {label: 'Estimated cost', value: formatINR(p.estimatedBudget)},
                {label: 'Approved cost', value: p.approvedBudget ? formatINR(p.approvedBudget) : 'Not yet recorded'},
                {label: 'Target beneficiaries', value: formatNumber(p.targetBeneficiaries)},
                {label: 'Who counts', value: p.beneficiaryDefinition ?? '—'},
                {label: 'How estimated', value: p.beneficiaryMethodology ?? '—'},
                {label: 'Duration', value: p.durationMonths ? `${p.durationMonths} months` : '—'},
                {label: 'Approval reference', value: p.approvalReference ?? '—'},
                {label: 'Listed on', value: formatDate(p.publishedAt)},
                {
                  label: 'Location',
                  value: p.isLocationSensitive ? 'Exact location withheld (sensitive site)' : (p.locationDescription ?? '—'),
                },
              ]}
            />
          </SurfaceCard>

          <SurfaceCard tone="muted" title="Why this matches you">
            <div className="flex flex-col gap-3">
              <ProgressBar
                label={`Match score ${data.match.score} of 100`}
                value={data.match.score}
                showValue
                tone={data.match.score >= 70 ? 'success' : 'accent'}
              />
              {data.match.reasons.length ? (
                <ul className="flex list-disc flex-col gap-1 ps-4 text-body-2-regular text-text-primary">
                  {data.match.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-body-2-regular text-text-secondary">
                  Update your sectors and preferred blocks in your profile for a personalised score.
                </p>
              )}
              <p className="text-caption-1-regular text-text-secondary">
                Score = sector fit (40) + block preference (25) + readiness (20) + fit with your typical contribution (15).
              </p>
            </div>
          </SurfaceCard>

          {data.indicators.length > 0 ? (
            <SurfaceCard title="Impact indicators">
              <div className="flex flex-col divide-y divide-separator-border">
                {data.indicators.map((i) => (
                  <div key={i.id} className="flex flex-col gap-0.5 py-2 first:pt-0 last:pb-0">
                    <span className="text-body-2-medium text-text-primary">{i.name}</span>
                    <span className="text-caption-1-regular text-text-secondary">
                      Baseline {formatNumber(i.baseline)} → target {formatNumber(i.target)} {i.unit}
                    </span>
                  </div>
                ))}
              </div>
            </SurfaceCard>
          ) : null}

          <AlertBanner
            tone="info"
            title="Your responsibilities"
            description="CSR eligibility, board approval and statutory compliance remain with your organization. The district facilitates coordination and does not receive or disburse CSR funds."
          />
        </div>
      </div>
    </div>
  );
}
