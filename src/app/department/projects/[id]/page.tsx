import {notFound} from 'next/navigation';
import {and, eq, isNull} from 'drizzle-orm';
import {FrozenBanner} from '@/components/admin/frozen';
import {ButtonLink} from '@/components/base/buttons/button';
import {SubmitCard} from '@/components/department/submit-card';
import {LinkTabs} from '@/components/department/url-tabs-pagination';
import {DocumentList} from '@/components/documents/document-list';
import {DocumentUploader} from '@/components/documents/document-uploader';
import {ProjectCoverEditor} from '@/components/projects/project-cover-editor';
import {MilestoneManager} from '@/components/monitoring/milestone-manager';
import {AlertBanner, DemoTag, MetadataGrid, PageHeader, ProjectStatusBadge, SurfaceCard} from '@/components/ui/common';
import {LifecycleStepper, ReviewThread, StatusTimeline} from '@/components/workflow/history';
import {getReviewThread, getStatusHistory, getTransitionOptions} from '@/components/workflow/options';
import {DepartmentReviewForm, InternalCommentForm} from '@/components/workflow/review-forms';
import {TransitionPanel} from '@/components/workflow/transition-panel';
import {READINESS_LABEL, SECTOR_META, formatDate, formatINR, formatNumber} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {can} from '@/server/rbac';
import {getDeptProjectDetail, proposalGaps} from '@/server/services/department';
import {listProjectDocuments} from '@/server/services/documents';
import {getFreeze} from '@/server/services/freeze';
import {listMilestones} from '@/server/services/milestones';

const MONITORED = ['PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION', 'DELAYED', 'COMPLETED', 'CLOSED'];

export default async function DepartmentProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{id: string}>;
  searchParams: Promise<{view?: string}>;
}) {
  const [{id}, {view: viewRaw}] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const actor = await requirePageActor({workspace: 'department'});
  const detail = await getDeptProjectDetail(actor, id);
  if (!detail) notFound();
  const p = detail.project;

  const [freeze, transitions, history, reviews, documents, milestones, orgs] = await Promise.all([
    getFreeze('project', p.id),
    getTransitionOptions(actor, p),
    getStatusHistory(p.id),
    getReviewThread(actor, p.id),
    listProjectDocuments(actor, p.id),
    listMilestones(p.id),
    getDb()
      .select({id: schema.organization.id, name: schema.organization.displayName})
      .from(schema.organization)
      .where(and(eq(schema.organization.kind, 'IMPLEMENTING_AGENCY'), isNull(schema.organization.deletedAt))),
  ]);
  // On a project the nodal officer added, only organizations already on it can be chosen.
  const nameable = p.isHistorical ? orgs.filter((o) => milestones.some((m) => m.ownerOrganizationId === o.id)) : orgs;
  const isSubmitter = can(actor.role, 'project.submit');
  const isReviewer = can(actor.role, 'project.review_department');
  const isOpen = freeze === null;
  const editable = isOpen && isSubmitter && (p.status === 'DRAFT' || p.status === 'CHANGES_REQUESTED');
  const panelTransitions = transitions.filter((t) => t.key !== 'submit' && t.key !== 'resubmit');
  const monitored = MONITORED.includes(p.status);
  const view = ['overview', 'documents', 'milestones', 'review', 'history'].includes(viewRaw ?? '') ? viewRaw! : 'overview';

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        title={p.title}
        eyebrow={
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-body-2-regular text-text-secondary">{p.referenceNumber}</span>
            <ProjectStatusBadge status={p.status} />
            <DemoTag isDemo={p.isDemo} compact />
          </div>
        }
        breadcrumbs={[
          {label: 'Department', href: '/department/dashboard'},
          {label: 'Projects', href: '/department/projects'},
          {label: p.referenceNumber},
        ]}
        actions={
          <div className="flex flex-wrap gap-2">
            {editable ? (
              <ButtonLink href={`/department/projects/${p.id}/edit`} variant="primary">
                Edit proposal
              </ButtonLink>
            ) : null}
            {['PUBLISHED', 'INTEREST_RECEIVED', 'PARTNERSHIP_IN_PROGRESS', 'PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION', 'DELAYED', 'COMPLETED'].includes(p.status) ? (
              <ButtonLink href={`/projects/${p.slug}`} variant="secondary">
                View public listing
              </ButtonLink>
            ) : null}
          </div>
        }
      />

      {freeze ? <FrozenBanner info={freeze} /> : null}

      <SurfaceCard>
        <LifecycleStepper status={p.status} />
      </SurfaceCard>

      {p.status === 'CHANGES_REQUESTED' && detail.latestReturn ? (
        <AlertBanner
          tone="warning"
          title="Returned for changes"
          description={`${detail.latestReturn.comments ?? ''} — ${detail.latestReturn.reviewerName ?? 'Reviewer'}, ${formatDate(detail.latestReturn.decidedAt)}`}
        />
      ) : null}
      {p.status === 'REJECTED' ? (
        <AlertBanner
          tone="danger"
          title="Not approved"
          description="See the review thread for the recorded decision and reference."
        />
      ) : null}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <LinkTabs
            value={view}
            tabs={[
              {value: 'overview', label: 'Overview'},
              {value: 'documents', label: 'Documents', count: documents.length},
              {value: 'milestones', label: 'Milestones', count: milestones.length},
              {value: 'review', label: 'Review thread', count: reviews.length},
              {value: 'history', label: 'History', count: history.length},
            ]}
          />

          {view === 'overview' ? (
            <div className="flex flex-col gap-4">
              <SurfaceCard title="Need">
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
                  {p.description ? (
                    <div className="flex flex-col gap-1">
                      <h3 className="text-body-medium text-text-primary">Description</h3>
                      <p className="text-body-regular text-text-secondary">{p.description}</p>
                    </div>
                  ) : null}
                </div>
              </SurfaceCard>

              <SurfaceCard title="Project cover photo (optional)">
                <ProjectCoverEditor
                  projectId={p.id}
                  initialUrl={p.coverImageUrl}
                  canEdit={isOpen && (editable || can(actor.role, 'project.view_internal'))}
                />
              </SurfaceCard>

              <SurfaceCard title="Results & sustainability">
                <MetadataGrid
                  items={[
                    {label: 'Expected outputs', value: p.expectedOutputs ?? '—'},
                    {label: 'Expected outcomes', value: p.expectedOutcomes ?? '—'},
                    {label: 'Environment', value: p.environmentalConsiderations ?? '—'},
                    {label: 'Operation & maintenance', value: p.operationMaintenancePlan ?? '—'},
                    {label: 'Scheme convergence', value: p.schemeConvergence ?? '—'},
                    {label: 'Beneficiary definition', value: p.beneficiaryDefinition ?? '—'},
                    {label: 'Estimation method', value: p.beneficiaryMethodology ?? '—'},
                  ]}
                />
              </SurfaceCard>
            </div>
          ) : null}

          {view === 'documents' ? (
            <div className="flex flex-col gap-4">
              <DocumentList
                documents={documents.map((d) => ({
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
                emptyText="No documents attached yet"
              />
              {isOpen && can(actor.role, 'document.upload') && !['CLOSED', 'ARCHIVED'].includes(p.status) ? (
                <SurfaceCard title="Attach a document" subtitle="Upload the DPR, technical estimate or supporting evidence. Choose who may see it.">
                  <DocumentUploader
                    projectId={p.id}
                    allowedTypes={['DPR', 'TECHNICAL_ESTIMATE', 'APPROVAL_ORDER', 'PHOTOGRAPH', 'PROGRESS_EVIDENCE', 'OTHER']}
                    defaultType="DPR"
                    supersedes={documents.map((d) => ({id: d.id, title: `${d.title} (v${d.version})`}))}
                  />
                </SurfaceCard>
              ) : null}
            </div>
          ) : null}

          {view === 'milestones' ? (
            monitored ? (
              <MilestoneManager
                projectId={p.id}
                milestones={milestones.map((m) => ({
                  id: m.id,
                  title: m.title,
                  deliverable: m.deliverable,
                  dueDate: m.dueDate,
                  status: m.status,
                  progressPercent: m.progressPercent,
                  ownerOrganizationId: m.ownerOrganizationId,
                  ownerName: orgs.find((o) => o.id === m.ownerOrganizationId)?.name ?? null,
                }))}
                canManage={isOpen && can(actor.role, 'milestone.manage') && p.status !== 'CLOSED'}
                organizations={nameable.map((o) => ({id: o.id, name: o.name ?? 'Organization'}))}
              />
            ) : (
              <AlertBanner
                tone="info"
                title="Milestones open after a partnership is formalized"
                description="Once a CSR partner and agreement are recorded, define dated milestones here. At least one is needed before implementation starts."
              />
            )
          ) : null}

          {view === 'review' ? (
            <div className="flex flex-col gap-4">
              <ReviewThread rows={reviews} />
              {isOpen && isReviewer && p.status === 'UNDER_REVIEW' ? (
                <SurfaceCard title="Department verification">
                  <DepartmentReviewForm projectId={p.id} />
                </SurfaceCard>
              ) : null}
              {isOpen && can(actor.role, 'project.comment_internal') ? (
                <SurfaceCard title="Internal comment">
                  <InternalCommentForm projectId={p.id} />
                </SurfaceCard>
              ) : null}
            </div>
          ) : null}

          {view === 'history' ? <StatusTimeline rows={history} /> : null}
        </div>

        <div className="flex flex-col gap-4">
          {editable ? <SubmitCard projectId={p.id} isResubmit={p.status === 'CHANGES_REQUESTED'} gaps={proposalGaps(p)} /> : null}
          {panelTransitions.length > 0 ? (
            <SurfaceCard title="Actions">
              <TransitionPanel projectId={p.id} transitions={panelTransitions} />
            </SurfaceCard>
          ) : null}
          {isOpen && isReviewer && p.status === 'UNDER_REVIEW' && view !== 'review' ? (
            <AlertBanner
              tone="info"
              title="Verification pending"
              description="Open the Review thread tab to record your verification remarks and recommend the proposal."
              action={
                <ButtonLink size="small" variant="secondary" href={`/department/projects/${p.id}?view=review`}>
                  Verify now
                </ButtonLink>
              }
            />
          ) : null}
          <SurfaceCard title="Key facts">
            <MetadataGrid
              className="!grid-cols-1"
              items={[
                {label: 'Sector', value: `${SECTOR_META[p.sector].label}${p.subsector ? ` · ${p.subsector}` : ''}`},
                {label: 'Readiness', value: READINESS_LABEL[p.readinessStatus]},
                {label: 'Location', value: [p.village, p.panchayat, `${detail.blockName} block`].filter(Boolean).join(', ')},
                {label: 'Location visibility', value: p.isLocationSensitive ? 'Sensitive — block only in public' : 'Village shown in public'},
                {label: 'Target beneficiaries', value: formatNumber(p.targetBeneficiaries)},
                {label: 'Estimated cost', value: formatINR(p.estimatedBudget)},
                {label: 'Approved cost', value: formatINR(p.approvedBudget)},
                {label: 'Duration', value: p.durationMonths ? `${p.durationMonths} months` : '—'},
                {label: 'Expected completion', value: formatDate(p.expectedCompletionDate)},
                {label: 'Approval reference', value: p.approvalReference ?? '—'},
                {label: 'Project owner', value: detail.ownerName ?? '—'},
                {label: 'Assigned reviewer', value: detail.reviewerName ?? 'Not assigned'},
                {label: 'Last updated', value: formatDate(p.updatedAt)},
              ]}
            />
          </SurfaceCard>
        </div>
      </div>
    </div>
  );
}
