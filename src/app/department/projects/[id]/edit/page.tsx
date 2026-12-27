import {notFound} from 'next/navigation';
import {ButtonLink} from '@/components/base/buttons/button';
import {ProposalWizard, type WizardValues} from '@/components/department/proposal-wizard';
import {AlertBanner, PageHeader, ProjectStatusBadge} from '@/components/ui/common';
import {requirePageActor} from '@/server/authz';
import {getDeptProjectDetail, getEditableProject, listActiveDepartments, listBlocks} from '@/server/services/department';

export const metadata = {title: 'Edit proposal'};

export default async function EditProposalPage({params}: {params: Promise<{id: string}>}) {
  const {id} = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const actor = await requirePageActor({workspace: 'department', permission: 'project.edit_own_department'});
  const p = await getEditableProject(actor, id);
  if (!p) notFound();
  const editable = p.status === 'DRAFT' || p.status === 'CHANGES_REQUESTED';
  const needsDepartmentPicker = !actor.departmentId;
  const [blocks, detail, departments] = await Promise.all([
    listBlocks(),
    p.status === 'CHANGES_REQUESTED' ? getDeptProjectDetail(actor, id) : Promise.resolve(null),
    needsDepartmentPicker ? listActiveDepartments() : Promise.resolve(undefined),
  ]);
  const asDateInput = (value: string | Date | null | undefined) => {
    if (!value) return '';
    if (typeof value === 'string') return value.slice(0, 10);
    return value.toISOString().slice(0, 10);
  };
  const initial: WizardValues = {
    departmentId: p.departmentId,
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
    estimateDate: asDateInput(p.estimateDate),
    durationMonths: p.durationMonths,
    startDate: asDateInput(p.startDate),
    expectedCompletionDate: asDateInput(p.expectedCompletionDate),
    expectedOutputs: p.expectedOutputs ?? '',
    expectedOutcomes: p.expectedOutcomes ?? '',
    environmentalConsiderations: p.environmentalConsiderations ?? '',
    operationMaintenancePlan: p.operationMaintenancePlan ?? '',
    schemeConvergence: p.schemeConvergence ?? '',
    coverImageUrl: p.coverImageUrl ?? '',
  };

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader
        title={`Edit · ${p.title}`}
        eyebrow={<ProjectStatusBadge status={p.status} />}
        breadcrumbs={[
          {label: 'Department', href: '/department/dashboard'},
          {label: 'Projects', href: '/department/projects'},
          {label: p.referenceNumber, href: `/department/projects/${p.id}`},
          {label: 'Edit'},
        ]}
        actions={
          <ButtonLink href={`/department/projects/${p.id}`} variant="secondary">
            View project
          </ButtonLink>
        }
      />
      {detail?.latestReturn ? (
        <AlertBanner
          tone="warning"
          title="Returned for changes"
          description={detail.latestReturn.comments ?? 'See the review thread on the project page.'}
        />
      ) : null}
      {editable ? (
        <ProposalWizard projectId={p.id} initial={initial} blocks={blocks} departments={departments} status={p.status} referenceNumber={p.referenceNumber} />
      ) : (
        <AlertBanner
          tone="info"
          title="This proposal is locked"
          description="Only drafts and proposals returned for changes can be edited. Ask the reviewer to return it if a correction is needed."
        />
      )}
    </div>
  );
}
