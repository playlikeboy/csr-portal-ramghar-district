import {notFound} from 'next/navigation';
import {eq} from 'drizzle-orm';
import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {requirePageActor} from '@/server/authz';
import {can} from '@/server/rbac';
import {getDb, schema} from '@/server/db';
import {getDeptProjectDetail, proposalGaps} from '@/server/services/department';
import {listProjectDocuments} from '@/server/services/documents';
import {listMilestones} from '@/server/services/milestones';
import {getReviewThread, getStatusHistory, getTransitionOptions} from '@/components/workflow/options';
import {LifecycleStepper, ReviewThread, StatusTimeline} from '@/components/workflow/history';
import {TransitionPanel} from '@/components/workflow/transition-panel';
import {DepartmentReviewForm, InternalCommentForm} from '@/components/workflow/review-forms';
import {DocumentList} from '@/components/documents/document-list';
import {DocumentUploader} from '@/components/documents/document-uploader';
import {MilestoneManager} from '@/components/monitoring/milestone-manager';
import {PageHeader, ProjectStatusBadge, DemoTag} from '@/components/ui/common';
import {SubmitCard} from '@/components/department/submit-card';
import {LinkTabs} from '@/components/department/url-tabs-pagination';
import {SECTOR_META, READINESS_LABEL, formatDate, formatINR, formatNumber} from '@/lib/format';

const MONITORED = ['PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION', 'DELAYED', 'COMPLETED', 'CLOSED'];

export default async function DepartmentProjectPage({params, searchParams}: {params: Promise<{id: string}>; searchParams: Promise<{view?: string}>}) {
  const [{id}, {view: viewRaw}] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const actor = await requirePageActor({workspace: 'department'});
  const detail = await getDeptProjectDetail(actor, id);
  if (!detail) notFound();
  const p = detail.project;

  const [transitions, history, reviews, documents, milestones, orgs] = await Promise.all([
    getTransitionOptions(actor, p),
    getStatusHistory(p.id),
    getReviewThread(actor, p.id),
    listProjectDocuments(actor, p.id),
    listMilestones(p.id),
    getDb().select({id: schema.organization.id, name: schema.organization.displayName}).from(schema.organization).where(eq(schema.organization.kind, 'IMPLEMENTING_AGENCY')),
  ]);
  const isSubmitter = can(actor.role, 'project.submit');
  const isReviewer = can(actor.role, 'project.review_department');
  const editable = isSubmitter && (p.status === 'DRAFT' || p.status === 'CHANGES_REQUESTED');
  const panelTransitions = transitions.filter((t) => t.key !== 'submit' && t.key !== 'resubmit');
  const monitored = MONITORED.includes(p.status);
  const view = ['overview', 'documents', 'milestones', 'review', 'history'].includes(viewRaw ?? '') ? viewRaw! : 'overview';

  return (
    <Layout
      height="auto"
      contentWidth={1200}
      content={
        <LayoutContent padding={6}>
          <VStack gap={5}>
            <PageHeader
              title={p.title}
              eyebrow={
                <HStack gap={2} vAlign="center" wrap="wrap">
                  <Text type="supporting">{p.referenceNumber}</Text>
                  <ProjectStatusBadge status={p.status} />
                  <DemoTag isDemo={p.isDemo} compact />
                </HStack>
              }
              breadcrumbs={[{label: 'Department', href: '/department/dashboard'}, {label: 'Projects', href: '/department/projects'}, {label: p.referenceNumber}]}
              actions={
                <>
                  {editable ? <Button href={`/department/projects/${p.id}/edit`} label="Edit proposal" variant="primary" /> : null}
                  {['PUBLISHED', 'INTEREST_RECEIVED', 'PARTNERSHIP_IN_PROGRESS', 'PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION', 'DELAYED', 'COMPLETED'].includes(p.status) ? (
                    <Button href={`/projects/${p.slug}`} label="View public listing" />
                  ) : null}
                </>
              }
            />
            <Card>
              <LifecycleStepper status={p.status} />
            </Card>

            {p.status === 'CHANGES_REQUESTED' && detail.latestReturn ? (
              <Banner
                status="warning"
                title="Returned for changes"
                description={`${detail.latestReturn.comments ?? ''} — ${detail.latestReturn.reviewerName ?? 'Reviewer'}, ${formatDate(detail.latestReturn.decidedAt)}`}
              />
            ) : null}
            {p.status === 'REJECTED' ? <Banner status="error" title="Not approved by the competent authority" description="See the review thread for the recorded decision and reference." /> : null}

            <Grid columns={{minWidth: 340, repeat: 'fit'}} gap={5} align="start">
              <VStack gap={4}>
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
                  <VStack gap={4}>
                    <Card>
                      <VStack gap={3}>
                        <Heading level={3}>Need</Heading>
                        <Text as="p">{p.needStatement}</Text>
                        {p.objectives ? (
                          <>
                            <Heading level={4}>Objectives</Heading>
                            <Text as="p">{p.objectives}</Text>
                          </>
                        ) : null}
                        {p.proposedIntervention ? (
                          <>
                            <Heading level={4}>Proposed intervention</Heading>
                            <Text as="p">{p.proposedIntervention}</Text>
                          </>
                        ) : null}
                        {p.description ? (
                          <>
                            <Heading level={4}>Description</Heading>
                            <Text as="p">{p.description}</Text>
                          </>
                        ) : null}
                      </VStack>
                    </Card>
                    <Card>
                      <MetadataList columns="multi" title="Results & sustainability">
                        <MetadataListItem label="Expected outputs">{p.expectedOutputs ?? '—'}</MetadataListItem>
                        <MetadataListItem label="Expected outcomes">{p.expectedOutcomes ?? '—'}</MetadataListItem>
                        <MetadataListItem label="Environment">{p.environmentalConsiderations ?? '—'}</MetadataListItem>
                        <MetadataListItem label="Operation & maintenance">{p.operationMaintenancePlan ?? '—'}</MetadataListItem>
                        <MetadataListItem label="Scheme convergence">{p.schemeConvergence ?? '—'}</MetadataListItem>
                        <MetadataListItem label="Beneficiary definition">{p.beneficiaryDefinition ?? '—'}</MetadataListItem>
                        <MetadataListItem label="Estimation method">{p.beneficiaryMethodology ?? '—'}</MetadataListItem>
                      </MetadataList>
                    </Card>
                  </VStack>
                ) : null}

                {view === 'documents' ? (
                  <VStack gap={4}>
                    <DocumentList documents={documents.map((d) => ({id: d.id, title: d.title, documentType: d.documentType, classification: d.classification, fileName: d.fileName, sizeBytes: d.sizeBytes, version: d.version, createdAt: d.createdAt, isDemo: d.isDemo}))} emptyText="No documents attached yet" />
                    {can(actor.role, 'document.upload') && !['CLOSED', 'ARCHIVED'].includes(p.status) ? (
                      <Card>
                        <VStack gap={2}>
                          <Heading level={3}>Attach a document</Heading>
                          <Text type="supporting">Upload the DPR, technical estimate or supporting evidence. Choose who may see it.</Text>
                          <DocumentUploader
                            projectId={p.id}
                            allowedTypes={['DPR', 'TECHNICAL_ESTIMATE', 'APPROVAL_ORDER', 'PHOTOGRAPH', 'PROGRESS_EVIDENCE', 'OTHER']}
                            defaultType="DPR"
                            supersedes={documents.map((d) => ({id: d.id, title: `${d.title} (v${d.version})`}))}
                          />
                        </VStack>
                      </Card>
                    ) : null}
                  </VStack>
                ) : null}

                {view === 'milestones' ? (
                  monitored ? (
                    <MilestoneManager
                      projectId={p.id}
                      milestones={milestones.map((m) => ({id: m.id, title: m.title, deliverable: m.deliverable, dueDate: m.dueDate, status: m.status, progressPercent: m.progressPercent, ownerOrganizationId: m.ownerOrganizationId, ownerName: orgs.find((o) => o.id === m.ownerOrganizationId)?.name ?? null}))}
                      canManage={can(actor.role, 'milestone.manage') && p.status !== 'CLOSED'}
                      organizations={orgs.map((o) => ({id: o.id, name: o.name ?? 'Organization'}))}
                    />
                  ) : (
                    <Banner status="info" title="Milestones open after a partnership is formalized" description="Once a CSR partner and agreement are recorded, define dated milestones here. At least one is needed before implementation starts." />
                  )
                ) : null}

                {view === 'review' ? (
                  <VStack gap={4}>
                    <ReviewThread rows={reviews} />
                    {isReviewer && p.status === 'UNDER_REVIEW' ? (
                      <Card>
                        <VStack gap={2}>
                          <Heading level={3}>Department verification</Heading>
                          <DepartmentReviewForm projectId={p.id} />
                        </VStack>
                      </Card>
                    ) : null}
                    {can(actor.role, 'project.comment_internal') ? (
                      <Card>
                        <VStack gap={2}>
                          <Heading level={3}>Internal comment</Heading>
                          <InternalCommentForm projectId={p.id} />
                        </VStack>
                      </Card>
                    ) : null}
                  </VStack>
                ) : null}

                {view === 'history' ? <StatusTimeline rows={history} /> : null}
              </VStack>

              <VStack gap={4}>
                {editable ? <SubmitCard projectId={p.id} isResubmit={p.status === 'CHANGES_REQUESTED'} gaps={proposalGaps(p)} /> : null}
                {panelTransitions.length > 0 ? (
                  <Card>
                    <VStack gap={2}>
                      <Text weight="semibold">Actions</Text>
                      <TransitionPanel projectId={p.id} transitions={panelTransitions} />
                    </VStack>
                  </Card>
                ) : null}
                {isReviewer && p.status === 'UNDER_REVIEW' && view !== 'review' ? (
                  <Banner status="info" title="Verification pending" description="Open the Review thread tab to record your verification remarks and recommend the proposal." endContent={<Button size="sm" href={`/department/projects/${p.id}?view=review`} label="Verify now" />} />
                ) : null}
                <Card>
                  <MetadataList title="Key facts">
                    <MetadataListItem label="Sector">{`${SECTOR_META[p.sector].label}${p.subsector ? ` · ${p.subsector}` : ''}`}</MetadataListItem>
                    <MetadataListItem label="Readiness">{READINESS_LABEL[p.readinessStatus]}</MetadataListItem>
                    <MetadataListItem label="Location">{[p.village, p.panchayat, `${detail.blockName} block`].filter(Boolean).join(', ')}</MetadataListItem>
                    <MetadataListItem label="Location visibility">{p.isLocationSensitive ? 'Sensitive — block only in public' : 'Village shown in public'}</MetadataListItem>
                    <MetadataListItem label="Target beneficiaries">{formatNumber(p.targetBeneficiaries)}</MetadataListItem>
                    <MetadataListItem label="Estimated cost">{formatINR(p.estimatedBudget)}</MetadataListItem>
                    <MetadataListItem label="Approved cost">{formatINR(p.approvedBudget)}</MetadataListItem>
                    <MetadataListItem label="Duration">{p.durationMonths ? `${p.durationMonths} months` : '—'}</MetadataListItem>
                    <MetadataListItem label="Expected completion">{formatDate(p.expectedCompletionDate)}</MetadataListItem>
                    <MetadataListItem label="Approval reference">{p.approvalReference ?? '—'}</MetadataListItem>
                    <MetadataListItem label="Project owner">{detail.ownerName ?? '—'}</MetadataListItem>
                    <MetadataListItem label="Assigned reviewer">{detail.reviewerName ?? 'Not assigned'}</MetadataListItem>
                    <MetadataListItem label="Last updated">{formatDate(p.updatedAt)}</MetadataListItem>
                  </MetadataList>
                </Card>
              </VStack>
            </Grid>
          </VStack>
        </LayoutContent>
      }
    />
  );
}
