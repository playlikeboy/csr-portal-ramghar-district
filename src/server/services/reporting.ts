import 'server-only';
/**
 * Partner reporting: progress updates, impact observations and financial reports.
 * Only organizations that take part in the project may report (see organization-projects.ts).
 * Verified expenditure is NEVER set here — it is recorded only by district reviewers.
 */
import {and, eq} from 'drizzle-orm';
import {getDb, schema} from '../db';
import type {Actor} from '../authz';
import {audit} from '../audit';
import {notifyRoles} from '../notifications';
import {assertPermission, ForbiddenError} from '../rbac';
import {UserFacingError} from '../action';
import {getWritableProject} from './projects';
import {isOrganizationProject} from './organization-projects';
import {getOwnOrganization} from './partner';
import {todayIST} from '@/lib/format';

const REPORTABLE = ['PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION', 'DELAYED', 'COMPLETED'];

async function assertPartnerProject(actor: Actor, projectId: string) {
  const org = await getOwnOrganization(actor);
  if (!(await isOrganizationProject(org.id, projectId))) throw new ForbiddenError('Your organization is not a partner on this project.');
  const p = await getWritableProject(projectId);
  if (!p) throw new UserFacingError('Project not found.');
  if (!REPORTABLE.includes(p.status)) throw new UserFacingError('Reports can be submitted once the partnership is formalized and until the project is completed.');
  return {org, p};
}

async function notifyReviewers(p: {id: string; departmentId: string; referenceNumber: string; title: string}, event: 'PROGRESS_SUBMITTED' | 'FINANCIAL_SUBMITTED', what: string) {
  await notifyRoles(['DISTRICT_CSR_NODAL_OFFICER'], {event, title: `${what}: ${p.referenceNumber} · ${p.title}`, href: '/admin/monitoring'});
  await notifyRoles(['DEPARTMENT_REVIEWER'], {event, title: `${what}: ${p.referenceNumber} · ${p.title}`, href: '/department/monitoring'}, {departmentId: p.departmentId});
}

export interface ProgressInput {
  projectId: string;
  milestoneId: string | null;
  periodStart: string;
  periodEnd: string;
  narrative: string;
  physicalProgressValue: string | null;
  physicalProgressUnit: string | null;
  milestoneProgressPercent: number | null;
  /** When resubmitting a returned update, the update being corrected. */
  replacesId: string | null;
}

export async function submitProgress(actor: Actor, input: ProgressInput) {
  assertPermission(actor.role, 'progress.submit');
  const {org, p} = await assertPartnerProject(actor, input.projectId);
  if (input.periodEnd < input.periodStart) throw new UserFacingError('The period end must be on or after the period start.');
  if (input.periodEnd > todayIST()) throw new UserFacingError('The reporting period cannot end in the future.');
  if ((input.physicalProgressValue === null) !== (input.physicalProgressUnit === null)) {
    throw new UserFacingError('Give both a physical progress value and its unit, or neither.');
  }
  if (input.milestoneId) {
    const [m] = await getDb().select().from(schema.milestone).where(eq(schema.milestone.id, input.milestoneId));
    if (!m || m.projectId !== p.id) throw new UserFacingError('Choose a milestone of this project.');
  }
  if (input.replacesId) {
    const [prev] = await getDb().select().from(schema.progressUpdate).where(eq(schema.progressUpdate.id, input.replacesId));
    if (!prev || prev.organizationId !== org.id) throw new ForbiddenError('You can only correct your own organization’s reports.');
    if (prev.projectId !== p.id) throw new UserFacingError('The report being corrected belongs to a different project.');
    if (prev.status !== 'RETURNED' && prev.status !== 'FLAGGED') throw new UserFacingError('Only returned or flagged reports can be corrected.');
  }
  const [row] = await getDb()
    .insert(schema.progressUpdate)
    .values({
      projectId: p.id,
      milestoneId: input.milestoneId,
      organizationId: org.id,
      periodStart: input.periodStart,
      periodEnd: input.periodEnd,
      narrative: input.narrative,
      physicalProgressValue: input.physicalProgressValue,
      physicalProgressUnit: input.physicalProgressUnit,
      milestoneProgressPercent: input.milestoneProgressPercent,
      status: 'SUBMITTED',
      submittedBy: actor.id,
    })
    .returning({id: schema.progressUpdate.id});
  await audit(actor, {
    action: input.replacesId ? 'progress.resubmit' : 'progress.submit',
    targetType: 'project',
    targetId: p.id,
    summary: `${p.referenceNumber}: progress ${input.periodStart}–${input.periodEnd}${input.replacesId ? ` (corrects ${input.replacesId})` : ''}`,
  });
  await notifyReviewers(p, 'PROGRESS_SUBMITTED', input.replacesId ? 'Corrected progress report' : 'Progress report submitted');
  return row;
}

export interface ImpactInput {
  indicatorId: string;
  periodStart: string;
  periodEnd: string;
  actualValue: string;
  measurementMethod: string;
  evidenceSource: string | null;
}

export async function submitImpactObservation(actor: Actor, input: ImpactInput) {
  assertPermission(actor.role, 'impact.submit');
  const [ind] = await getDb().select().from(schema.impactIndicator).where(eq(schema.impactIndicator.id, input.indicatorId));
  if (!ind) throw new UserFacingError('Indicator not found.');
  const {p} = await assertPartnerProject(actor, ind.projectId);
  if (input.periodEnd < input.periodStart) throw new UserFacingError('The period end must be on or after the period start.');
  const [dup] = await getDb()
    .select({id: schema.impactObservation.id})
    .from(schema.impactObservation)
    .where(and(eq(schema.impactObservation.indicatorId, ind.id), eq(schema.impactObservation.periodStart, input.periodStart), eq(schema.impactObservation.periodEnd, input.periodEnd)));
  if (dup) throw new UserFacingError('An observation for this indicator and period already exists.');
  const [row] = await getDb()
    .insert(schema.impactObservation)
    .values({
      indicatorId: ind.id,
      periodStart: input.periodStart,
      periodEnd: input.periodEnd,
      actualValue: input.actualValue,
      measurementMethod: input.measurementMethod,
      evidenceSource: input.evidenceSource,
      reportedBy: actor.id,
      reviewStatus: 'SUBMITTED',
    })
    .returning({id: schema.impactObservation.id});
  await audit(actor, {action: 'impact.submit', targetType: 'project', targetId: p.id, summary: `${p.referenceNumber}: ${ind.name} = ${input.actualValue} ${ind.unit}`});
  await notifyReviewers(p, 'PROGRESS_SUBMITTED', `Impact observation (${ind.name})`);
  return row;
}

export interface FinancialInput {
  projectId: string;
  periodStart: string;
  periodEnd: string;
  csrCommitment: string | null;
  fundsReleased: string | null;
  expenditureReported: string | null;
  otherSchemeFunding: string | null;
  otherSchemeName: string | null;
}

export async function submitFinancialReport(actor: Actor, input: FinancialInput) {
  assertPermission(actor.role, 'financial.submit');
  const {org, p} = await assertPartnerProject(actor, input.projectId);
  if (input.periodEnd < input.periodStart) throw new UserFacingError('The period end must be on or after the period start.');
  if (!input.fundsReleased && !input.expenditureReported && !input.otherSchemeFunding && !input.csrCommitment) {
    throw new UserFacingError('Enter at least one amount.');
  }
  if (input.otherSchemeFunding && !input.otherSchemeName) throw new UserFacingError('Name the scheme for other scheme funding.');
  // Agencies cannot state a CSR commitment; that is the funder's figure.
  const csrCommitment = actor.role === 'CORPORATE_USER' ? input.csrCommitment : null;
  const [row] = await getDb()
    .insert(schema.financialReport)
    .values({
      projectId: p.id,
      organizationId: org.id,
      periodStart: input.periodStart,
      periodEnd: input.periodEnd,
      csrCommitment,
      fundsReleased: input.fundsReleased,
      expenditureReported: input.expenditureReported,
      otherSchemeFunding: input.otherSchemeFunding,
      otherSchemeName: input.otherSchemeName,
      status: 'SUBMITTED',
      submittedBy: actor.id,
    })
    .returning({id: schema.financialReport.id});
  await audit(actor, {action: 'financial.submit', targetType: 'project', targetId: p.id, summary: `${p.referenceNumber}: financial report ${input.periodStart}–${input.periodEnd}`, after: {...input, csrCommitment}});
  await notifyReviewers(p, 'FINANCIAL_SUBMITTED', 'Financial report submitted');
  return row;
}
