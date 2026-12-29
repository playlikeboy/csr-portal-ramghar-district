import 'server-only';
import {notFound} from 'next/navigation';
import {ButtonLink} from '@/components/base/buttons/button';
import {DocumentList} from '@/components/documents/document-list';
import {AlertBanner, DemoTag, MetadataGrid, PageHeader, ProjectStatusBadge, SurfaceCard, ToneChip, filledItems} from '@/components/ui/common';
import {ProgressBar} from '@/components/ui/progress';
import {LifecycleStepper} from '@/components/workflow/history';
import {INTEREST_LABEL, MILESTONE_LABEL, READINESS_LABEL, SECTOR_META, formatDate, formatINR, formatNumber} from '@/lib/format';
import type {Actor} from '@/server/authz';
import {getPartnerProject, listOrgMembers} from '@/server/services/partner';
import {BookmarkButton} from './bookmark-button';
import {ExpressInterest} from './express-interest';
import {MoneyRow} from './views';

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

  const results = filledItems([
    {label: 'Outputs', value: p.expectedOutputs},
    {label: 'Outcomes', value: p.expectedOutcomes},
    {label: 'Upkeep', value: p.operationMaintenancePlan},
    {label: 'Environment', value: p.environmentalConsiderations},
    {label: 'Other schemes', value: p.schemeConvergence},
  ]);

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        breadcrumbs={[data.isPartner ? {label: 'Projects', href: isAgency ? '/agency/projects' : '/corporate/monitoring'} : {label: listLabel, href: basePath}, {label: p.referenceNumber}]}
        title={p.title}
        eyebrow={
          <div className="flex flex-wrap items-center gap-1.5">
            <ToneChip tone={SECTOR_META[p.sector].color} label={SECTOR_META[p.sector].label} />
            <ProjectStatusBadge status={p.status} />
            {data.isPartner ? (
              <ToneChip tone="cyan" label="Your project" />
            ) : (
              <ToneChip tone="neutral" label={READINESS_LABEL[p.readinessStatus] ?? p.readinessStatus} />
            )}
            <DemoTag isDemo={p.isDemo} />
          </div>
        }
        description={`${p.referenceNumber} · ${p.village ? `${p.village}, ` : ''}${p.panchayat ? `${p.panchayat} panchayat, ` : ''}${data.blockName} block · ${data.departmentName}`}
        actions={
          data.isPartner ? undefined : (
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
          )
        }
      />

      <LifecycleStepper status={p.status} />

      <MoneyRow money={data.money} />

      {data.ownInterests.length > 0 ? (
        <AlertBanner
          tone="info"
          title={`Your organization’s interest: ${INTEREST_LABEL[data.ownInterests[0].status] ?? data.ownInterests[0].status}`}
          description={
            data.ownInterests[0].nextAction
              ? `Next step: ${data.ownInterests[0].nextAction}${data.ownInterests[0].nextActionDue ? ` (by ${formatDate(data.ownInterests[0].nextActionDue)})` : ''}`
              : 'The district will contact you.'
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
                  <h3 className="text-body-medium text-text-primary">Planned work</h3>
                  <p className="text-body-regular text-text-secondary">{p.proposedIntervention}</p>
                </div>
              ) : null}
              {p.description ? <p className="text-body-2-regular text-text-secondary">{p.description}</p> : null}
            </div>
          </SurfaceCard>

          {results.length > 0 ? (
            <SurfaceCard title="Expected results">
              <MetadataGrid items={results} />
            </SurfaceCard>
          ) : null}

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

          {data.documents.length > 0 ? (
            <SurfaceCard title="Documents">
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
                emptyText="No documents yet."
              />
            </SurfaceCard>
          ) : null}
        </div>

        <div className="flex flex-col gap-4">
          <SurfaceCard title="At a glance">
            <MetadataGrid
              className="!grid-cols-1"
              items={filledItems([
                {label: 'Estimated cost', value: data.money.sanctioned > 0 ? null : formatINR(p.estimatedBudget)},
                {label: 'Beneficiaries', value: p.targetBeneficiaries ? formatNumber(p.targetBeneficiaries) : null},
                {label: 'Approval reference', value: p.approvalReference},
                {label: 'Listed on', value: p.publishedAt ? formatDate(p.publishedAt) : null},
                {label: 'Location', value: p.isLocationSensitive ? 'Not shown (sensitive site)' : p.locationDescription},
              ])}
            />
          </SurfaceCard>

          {OPEN.includes(p.status) ? (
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
                    Add your sectors and blocks in your profile for a better score.
                  </p>
                )}
              </div>
            </SurfaceCard>
          ) : null}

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

        </div>
      </div>
    </div>
  );
}
