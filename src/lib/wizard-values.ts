import type {ApprovalValues, WizardValues} from '@/components/department/proposal-wizard';
import type {project} from '@/server/db/schema';

type ProjectRow = typeof project.$inferSelect;

/** A saved project as the values of the proposal form. */
export function toWizardValues(p: ProjectRow): WizardValues {
  return {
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
    estimateDate: p.estimateDate ?? '',
    durationMonths: p.durationMonths,
    startDate: p.startDate ?? '',
    expectedCompletionDate: p.expectedCompletionDate ?? '',
    expectedOutputs: p.expectedOutputs ?? '',
    expectedOutcomes: p.expectedOutcomes ?? '',
    environmentalConsiderations: p.environmentalConsiderations ?? '',
    operationMaintenancePlan: p.operationMaintenancePlan ?? '',
    schemeConvergence: p.schemeConvergence ?? '',
    coverImageUrl: p.coverImageUrl ?? '',
  };
}

export function toApprovalValues(p: ProjectRow): ApprovalValues {
  return {
    approvedBudget: p.approvedBudget === null ? null : Number(p.approvedBudget),
    approvalReference: p.approvalReference ?? '',
    sanctionLetterDate: p.sanctionLetterDate ?? '',
    financialYear: p.financialYear ?? '',
  };
}
