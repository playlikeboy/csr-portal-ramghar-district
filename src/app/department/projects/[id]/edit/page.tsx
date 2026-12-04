import {notFound} from 'next/navigation';
import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {VStack} from '@astryxdesign/core/Stack';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {requirePageActor} from '@/server/authz';
import {getEditableProject, getDeptProjectDetail, listBlocks} from '@/server/services/department';
import {PageHeader, ProjectStatusBadge} from '@/components/ui/common';
import {ProposalWizard, type WizardValues} from '@/components/department/proposal-wizard';

export const metadata = {title: 'Edit proposal'};

export default async function EditProposalPage({params}: {params: Promise<{id: string}>}) {
  const {id} = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const actor = await requirePageActor({workspace: 'department', permission: 'project.edit_own_department'});
  const p = await getEditableProject(actor, id);
  if (!p) notFound();
  const editable = p.status === 'DRAFT' || p.status === 'CHANGES_REQUESTED';
  const [blocks, detail] = await Promise.all([listBlocks(), p.status === 'CHANGES_REQUESTED' ? getDeptProjectDetail(actor, id) : Promise.resolve(null)]);
  const initial: WizardValues = {
    title: p.title,
    sector: p.sector,
    subsector: p.subsector ?? '',
    readinessStatus: p.readinessStatus,
    needStatement: p.needStatement,
    objectives: p.objectives ?? '',
    proposedIntervention: p.proposedIntervention ?? '',
    description: p.description ?? '',
    blockId: p.blockId,
    panchayat: p.panchayat ?? '',
    village: p.village ?? '',
    locationDescription: p.locationDescription ?? '',
    latitude: p.latitude,
    longitude: p.longitude,
    isLocationSensitive: p.isLocationSensitive,
    targetBeneficiaries: p.targetBeneficiaries,
    beneficiaryDefinition: p.beneficiaryDefinition ?? '',
    beneficiaryMethodology: p.beneficiaryMethodology ?? '',
    estimatedBudget: Number(p.estimatedBudget),
    estimateDate: p.estimateDate ?? '',
    durationMonths: p.durationMonths,
    startDate: p.startDate ?? '',
    expectedCompletionDate: p.expectedCompletionDate ?? '',
    expectedOutputs: p.expectedOutputs ?? '',
    expectedOutcomes: p.expectedOutcomes ?? '',
    environmentalConsiderations: p.environmentalConsiderations ?? '',
    operationMaintenancePlan: p.operationMaintenancePlan ?? '',
    schemeConvergence: p.schemeConvergence ?? '',
  };
  return (
    <Layout
      height="auto"
      contentWidth={1040}
      content={
        <LayoutContent padding={6}>
          <VStack gap={5}>
            <PageHeader
              title={`Edit · ${p.title}`}
              eyebrow={<ProjectStatusBadge status={p.status} />}
              breadcrumbs={[{label: 'Department', href: '/department/dashboard'}, {label: 'Projects', href: '/department/projects'}, {label: p.referenceNumber, href: `/department/projects/${p.id}`}, {label: 'Edit'}]}
              actions={<Button href={`/department/projects/${p.id}`} label="View project" />}
            />
            {detail?.latestReturn ? (
              <Banner status="warning" title="Returned for changes" description={detail.latestReturn.comments ?? 'See the review thread on the project page.'} />
            ) : null}
            {editable ? (
              <ProposalWizard projectId={p.id} initial={initial} blocks={blocks} status={p.status} referenceNumber={p.referenceNumber} />
            ) : (
              <Banner status="info" title="This proposal is locked" description="Only drafts and proposals returned for changes can be edited. Ask the reviewer to return it if a correction is needed." />
            )}
          </VStack>
        </LayoutContent>
      }
    />
  );
}
