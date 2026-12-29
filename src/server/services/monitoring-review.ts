import 'server-only';
import {and, desc, eq, inArray, isNull} from 'drizzle-orm';
import {alias} from 'drizzle-orm/pg-core';
import {getDb, schema, withTransaction} from '../db';
import type {Actor} from '../authz';
import {audit} from '../audit';
import {can, ForbiddenError} from '../rbac';
import {UserFacingError} from '../action';
import {notifyRoles, notifyUsers} from '../notifications';
import {getWritableProject} from './projects';
import {todayIST} from '@/lib/format';

const projectCols = {
  projectId: schema.project.id,
  projectTitle: schema.project.title,
  projectRef: schema.project.referenceNumber,
  projectStatus: schema.project.status,
  sector: schema.project.sector,
  departmentId: schema.project.departmentId,
  departmentName: schema.department.name,
  blockName: schema.administrativeUnit.name,
};

/* ───────────── Milestones across projects ───────────── */

export async function listAllMilestones() {
  return getDb()
    .select({
      id: schema.milestone.id,
      title: schema.milestone.title,
      deliverable: schema.milestone.deliverable,
      dueDate: schema.milestone.dueDate,
      status: schema.milestone.status,
      progressPercent: schema.milestone.progressPercent,
      completedAt: schema.milestone.completedAt,
      ownerName: schema.organization.legalName,
      ...projectCols,
    })
    .from(schema.milestone)
    .innerJoin(schema.project, eq(schema.project.id, schema.milestone.projectId))
    .innerJoin(schema.department, eq(schema.department.id, schema.project.departmentId))
    .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, schema.project.blockId))
    .leftJoin(schema.organization, eq(schema.organization.id, schema.milestone.ownerOrganizationId))
    .where(isNull(schema.project.deletedAt))
    .orderBy(schema.milestone.dueDate);
}
export type MilestoneRow = Awaited<ReturnType<typeof listAllMilestones>>[number];

/** Derived timing bucket shown in monitoring filters. */
export function milestoneTiming(m: {status: string; dueDate: string}, today = todayIST(), soonDays = 14): 'DONE' | 'OVERDUE' | 'DUE_SOON' | 'UPCOMING' {
  if (m.status === 'COMPLETED') return 'DONE';
  if (m.dueDate < today) return 'OVERDUE';
  const soon = new Date(Date.now() + soonDays * 86400000).toISOString().slice(0, 10);
  return m.dueDate <= soon ? 'DUE_SOON' : 'UPCOMING';
}

/* ───────────── Progress updates ───────────── */

export async function listProgressUpdates() {
  const submitter = alias(schema.user, 'submitter');
  const reviewer = alias(schema.user, 'reviewer');
  return getDb()
    .select({
      id: schema.progressUpdate.id,
      periodStart: schema.progressUpdate.periodStart,
      periodEnd: schema.progressUpdate.periodEnd,
      narrative: schema.progressUpdate.narrative,
      physicalProgressValue: schema.progressUpdate.physicalProgressValue,
      physicalProgressUnit: schema.progressUpdate.physicalProgressUnit,
      milestoneProgressPercent: schema.progressUpdate.milestoneProgressPercent,
      status: schema.progressUpdate.status,
      reviewComment: schema.progressUpdate.reviewComment,
      reviewedAt: schema.progressUpdate.reviewedAt,
      createdAt: schema.progressUpdate.createdAt,
      isDemo: schema.progressUpdate.isDemo,
      milestoneId: schema.progressUpdate.milestoneId,
      milestoneTitle: schema.milestone.title,
      organizationName: schema.organization.legalName,
      submittedBy: schema.progressUpdate.submittedBy,
      submitterName: submitter.name,
      reviewerName: reviewer.name,
      ...projectCols,
    })
    .from(schema.progressUpdate)
    .innerJoin(schema.project, eq(schema.project.id, schema.progressUpdate.projectId))
    .innerJoin(schema.department, eq(schema.department.id, schema.project.departmentId))
    .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, schema.project.blockId))
    .leftJoin(schema.milestone, eq(schema.milestone.id, schema.progressUpdate.milestoneId))
    .leftJoin(schema.organization, eq(schema.organization.id, schema.progressUpdate.organizationId))
    .leftJoin(submitter, eq(submitter.id, schema.progressUpdate.submittedBy))
    .leftJoin(reviewer, eq(reviewer.id, schema.progressUpdate.reviewedBy))
    .where(isNull(schema.project.deletedAt))
    .orderBy(desc(schema.progressUpdate.createdAt));
}
export type ProgressRow = Awaited<ReturnType<typeof listProgressUpdates>>[number];

/** Evidence documents attached to projects (PROGRESS_EVIDENCE / PHOTOGRAPH), keyed by project. */
export async function listEvidenceByProject(projectIds: string[]) {
  if (projectIds.length === 0) return [];
  return getDb()
    .select({id: schema.document.id, projectId: schema.document.projectId, title: schema.document.title, documentType: schema.document.documentType, createdAt: schema.document.createdAt})
    .from(schema.document)
    .where(and(inArray(schema.document.projectId, projectIds), inArray(schema.document.documentType, ['PROGRESS_EVIDENCE', 'PHOTOGRAPH'])))
    .orderBy(desc(schema.document.createdAt));
}

/**
 * Accept / return / flag a progress update. Accepting also applies the reported milestone progress.
 */
export async function reviewProgressUpdate(actor: Actor, id: string, decision: 'ACCEPTED' | 'RETURNED' | 'FLAGGED', comment: string) {
  if (!can(actor.role, 'progress.review')) throw new ForbiddenError();
  const [u] = await getDb().select().from(schema.progressUpdate).where(eq(schema.progressUpdate.id, id));
  if (!u) throw new UserFacingError('Progress update not found.');
  if (u.status !== 'SUBMITTED' && u.status !== 'FLAGGED') throw new UserFacingError('This update has already been reviewed.');
  if (decision !== 'ACCEPTED' && !comment.trim()) throw new UserFacingError('Explain what needs to be corrected or why it is flagged.');
  const p = await getWritableProject(u.projectId);
  if (!p) throw new UserFacingError('Project not found.');
  if ((actor.role === 'DEPARTMENT_REVIEWER' || actor.role === 'DEPARTMENT_SUBMITTER') && actor.departmentId !== p.departmentId) throw new ForbiddenError();

  await withTransaction(async (tx) => {
    await tx.update(schema.progressUpdate).set({status: decision, reviewedBy: actor.id, reviewedAt: new Date(), reviewComment: comment.trim() || null}).where(eq(schema.progressUpdate.id, id));
    if (decision === 'ACCEPTED' && u.milestoneId && u.milestoneProgressPercent != null) {
      const pct = Math.max(0, Math.min(100, u.milestoneProgressPercent));
      await tx
        .update(schema.milestone)
        .set({progressPercent: pct, ...(pct >= 100 ? {status: 'COMPLETED' as const, completedAt: new Date()} : {status: 'IN_PROGRESS' as const})})
        .where(eq(schema.milestone.id, u.milestoneId));
    }
    await audit(actor, {action: `progress.${decision.toLowerCase()}`, targetType: 'progress_update', targetId: id, summary: `${p.referenceNumber}: progress ${u.periodStart}–${u.periodEnd} ${decision.toLowerCase()}`, before: {status: u.status}, after: {status: decision, comment}}, tx);
  });
  const event = decision === 'ACCEPTED' ? 'PROGRESS_ACCEPTED' : 'PROGRESS_RETURNED';
  await notifyUsers([u.submittedBy], {
    event,
    title: `Progress report ${decision === 'ACCEPTED' ? 'accepted' : decision === 'RETURNED' ? 'returned for correction' : 'flagged for discrepancy'}: ${p.referenceNumber}`,
    body: comment || undefined,
    href: '/agency/progress',
  });
}

/* ───────────── Financial reports ───────────── */

export async function listFinancialReports() {
  return getDb()
    .select({
      id: schema.financialReport.id,
      periodStart: schema.financialReport.periodStart,
      periodEnd: schema.financialReport.periodEnd,
      csrCommitment: schema.financialReport.csrCommitment,
      fundsReleased: schema.financialReport.fundsReleased,
      expenditureReported: schema.financialReport.expenditureReported,
      expenditureVerified: schema.financialReport.expenditureVerified,
      otherSchemeFunding: schema.financialReport.otherSchemeFunding,
      otherSchemeName: schema.financialReport.otherSchemeName,
      status: schema.financialReport.status,
      reviewComment: schema.financialReport.reviewComment,
      reviewedAt: schema.financialReport.reviewedAt,
      submittedBy: schema.financialReport.submittedBy,
      isDemo: schema.financialReport.isDemo,
      organizationId: schema.financialReport.organizationId,
      organizationName: schema.organization.legalName,
      estimatedBudget: schema.project.estimatedBudget,
      approvedBudget: schema.project.approvedBudget,
      ...projectCols,
    })
    .from(schema.financialReport)
    .innerJoin(schema.project, eq(schema.project.id, schema.financialReport.projectId))
    .innerJoin(schema.department, eq(schema.department.id, schema.project.departmentId))
    .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, schema.project.blockId))
    .leftJoin(schema.organization, eq(schema.organization.id, schema.financialReport.organizationId))
    .where(isNull(schema.project.deletedAt))
    .orderBy(desc(schema.financialReport.periodEnd));
}
export type FinancialRow = Awaited<ReturnType<typeof listFinancialReports>>[number];

/**
 * Verify or return a financial report. The verified amount is entered by the reviewer — it is never
 * copied automatically from the reported amount.
 */
export async function reviewFinancialReport(actor: Actor, id: string, input: {decision: 'VERIFIED' | 'RETURNED'; expenditureVerified?: number | null; comment: string}) {
  if (!can(actor.role, 'financial.review')) throw new ForbiddenError();
  const [r] = await getDb().select().from(schema.financialReport).where(eq(schema.financialReport.id, id));
  if (!r) throw new UserFacingError('Financial report not found.');
  if (r.status === 'VERIFIED') throw new UserFacingError('This report is already verified.');
  if (input.decision === 'RETURNED' && !input.comment.trim()) throw new UserFacingError('Explain what must be corrected.');
  if (input.decision === 'VERIFIED') {
    if (input.expenditureVerified == null || !Number.isFinite(input.expenditureVerified) || input.expenditureVerified < 0) throw new UserFacingError('Enter the expenditure amount you verified against evidence.');
    if (r.expenditureReported != null && input.expenditureVerified > Number(r.expenditureReported)) throw new UserFacingError('Verified expenditure cannot exceed the reported expenditure.');
  }
  const p = await getWritableProject(r.projectId);
  if (!p) throw new UserFacingError('Project not found.');
  await withTransaction(async (tx) => {
    await tx
      .update(schema.financialReport)
      .set({
        status: input.decision,
        expenditureVerified: input.decision === 'VERIFIED' ? String(input.expenditureVerified) : r.expenditureVerified,
        reviewedBy: actor.id,
        reviewedAt: new Date(),
        reviewComment: input.comment.trim() || null,
      })
      .where(eq(schema.financialReport.id, id));
    await audit(actor, {action: `financial.${input.decision.toLowerCase()}`, targetType: 'financial_report', targetId: id, summary: `${p.referenceNumber}: financial report ${r.periodStart}–${r.periodEnd} ${input.decision.toLowerCase()}`, before: {status: r.status, expenditureVerified: r.expenditureVerified}, after: input}, tx);
  });
  if (r.submittedBy) {
    await notifyUsers([r.submittedBy], {event: 'FINANCIAL_SUBMITTED', title: `Financial report ${input.decision === 'VERIFIED' ? 'verified' : 'returned'}: ${p.referenceNumber}`, body: input.comment || undefined, href: '/agency/financials'});
  }
}

/* ───────────── Impact ───────────── */

export async function listIndicatorsWithObservations() {
  const db = getDb();
  const indicators = await db
    .select({
      id: schema.impactIndicator.id,
      name: schema.impactIndicator.name,
      definition: schema.impactIndicator.definition,
      unit: schema.impactIndicator.unit,
      baseline: schema.impactIndicator.baseline,
      target: schema.impactIndicator.target,
      methodology: schema.impactIndicator.methodology,
      frequency: schema.impactIndicator.frequency,
      disaggregation: schema.impactIndicator.disaggregation,
      source: schema.impactIndicator.source,
      ...projectCols,
    })
    .from(schema.impactIndicator)
    .innerJoin(schema.project, eq(schema.project.id, schema.impactIndicator.projectId))
    .innerJoin(schema.department, eq(schema.department.id, schema.project.departmentId))
    .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, schema.project.blockId))
    .where(isNull(schema.project.deletedAt))
    .orderBy(schema.project.referenceNumber, schema.impactIndicator.name);
  const ids = indicators.map((i) => i.id);
  const reporter = alias(schema.user, 'reporter');
  const observations = ids.length
    ? await db
        .select({
          id: schema.impactObservation.id,
          indicatorId: schema.impactObservation.indicatorId,
          periodStart: schema.impactObservation.periodStart,
          periodEnd: schema.impactObservation.periodEnd,
          actualValue: schema.impactObservation.actualValue,
          measurementMethod: schema.impactObservation.measurementMethod,
          evidenceSource: schema.impactObservation.evidenceSource,
          evidenceDocumentId: schema.impactObservation.evidenceDocumentId,
          reviewStatus: schema.impactObservation.reviewStatus,
          isDemo: schema.impactObservation.isDemo,
          createdAt: schema.impactObservation.createdAt,
          reportedBy: schema.impactObservation.reportedBy,
          reporterName: reporter.name,
        })
        .from(schema.impactObservation)
        .leftJoin(reporter, eq(reporter.id, schema.impactObservation.reportedBy))
        .where(inArray(schema.impactObservation.indicatorId, ids))
        .orderBy(desc(schema.impactObservation.periodEnd))
    : [];
  return indicators.map((i) => {
    const obs = observations.filter((o) => o.indicatorId === i.id);
    const latestAccepted = obs.find((o) => o.reviewStatus === 'ACCEPTED');
    return {...i, observations: obs, latestAccepted: latestAccepted ?? null, pendingCount: obs.filter((o) => o.reviewStatus === 'SUBMITTED' || o.reviewStatus === 'FLAGGED').length};
  });
}
export type IndicatorRow = Awaited<ReturnType<typeof listIndicatorsWithObservations>>[number];

export async function reviewImpactObservation(actor: Actor, id: string, decision: 'ACCEPTED' | 'RETURNED' | 'FLAGGED', comment: string) {
  if (!can(actor.role, 'impact.manage')) throw new ForbiddenError();
  const [o] = await getDb().select().from(schema.impactObservation).where(eq(schema.impactObservation.id, id));
  if (!o) throw new UserFacingError('Observation not found.');
  const [indicator] = await getDb().select({projectId: schema.impactIndicator.projectId}).from(schema.impactIndicator).where(eq(schema.impactIndicator.id, o.indicatorId));
  if (!indicator || !(await getWritableProject(indicator.projectId))) throw new UserFacingError('Project not found.');
  if (o.reviewStatus === 'ACCEPTED') throw new UserFacingError('This observation is already accepted.');
  if (decision !== 'ACCEPTED' && !comment.trim()) throw new UserFacingError('Explain what needs to be corrected.');
  await withTransaction(async (tx) => {
    await tx.update(schema.impactObservation).set({reviewStatus: decision, reviewedBy: actor.id}).where(eq(schema.impactObservation.id, id));
    await audit(actor, {action: `impact.observation_${decision.toLowerCase()}`, targetType: 'impact_observation', targetId: id, summary: `Observation ${o.periodStart}–${o.periodEnd}: ${decision.toLowerCase()}${comment ? ` — ${comment}` : ''}`}, tx);
  });
  if (o.reportedBy) {
    await notifyUsers([o.reportedBy], {event: decision === 'ACCEPTED' ? 'PROGRESS_ACCEPTED' : 'PROGRESS_RETURNED', title: `Impact observation ${decision.toLowerCase()}`, body: comment || undefined, href: '/agency/impact'});
  }
}

export async function createImpactIndicator(
  actor: Actor,
  input: {projectId: string; name: string; definition: string; unit: string; baseline?: number | null; target?: number | null; methodology: string; frequency: string; disaggregation?: string | null; source?: string | null},
) {
  if (!can(actor.role, 'impact.manage')) throw new ForbiddenError();
  const p = await getWritableProject(input.projectId);
  if (!p) throw new UserFacingError('Project not found.');
  const id = crypto.randomUUID();
  await withTransaction(async (tx) => {
    await tx.insert(schema.impactIndicator).values({
      id,
      projectId: p.id,
      name: input.name,
      definition: input.definition,
      unit: input.unit,
      baseline: input.baseline != null ? String(input.baseline) : null,
      target: input.target != null ? String(input.target) : null,
      methodology: input.methodology,
      frequency: input.frequency,
      disaggregation: input.disaggregation ?? null,
      source: input.source ?? null,
    });
    await audit(actor, {action: 'impact.indicator_create', targetType: 'project', targetId: p.id, summary: `${p.referenceNumber}: indicator “${input.name}” (${input.unit})`}, tx);
  });
  // Tell the project's implementing partners there is a new indicator to report against.
  const parties = await getDb()
    .select({orgId: schema.partnershipParty.organizationId})
    .from(schema.partnershipParty)
    .innerJoin(schema.partnership, eq(schema.partnership.id, schema.partnershipParty.partnershipId))
    .where(and(eq(schema.partnership.projectId, p.id), eq(schema.partnershipParty.partyRole, 'IMPLEMENTING_AGENCY')));
  for (const {orgId} of parties) {
    await notifyRoles(['IMPLEMENTING_AGENCY_USER'], {event: 'MILESTONE_DUE', title: `New impact indicator to report: ${input.name}`, body: `${p.referenceNumber} · ${p.title}`, href: '/agency/impact'}, {organizationId: orgId});
  }
  return id;
}

/** Projects that can carry indicators (partnership stage onward). */
export async function listMonitorableProjects() {
  return getDb()
    .select({id: schema.project.id, title: schema.project.title, ref: schema.project.referenceNumber, status: schema.project.status})
    .from(schema.project)
    .where(and(isNull(schema.project.deletedAt), inArray(schema.project.status, ['PARTNERSHIP_IN_PROGRESS', 'PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION', 'DELAYED', 'COMPLETED', 'CLOSED', 'PUBLISHED', 'INTEREST_RECEIVED'])))
    .orderBy(schema.project.referenceNumber);
}

/* ───────────── Project health ───────────── */

export async function projectHealth() {
  const db = getDb();
  const projects = await db
    .select({...projectCols, expectedCompletionDate: schema.project.expectedCompletionDate, startDate: schema.project.startDate})
    .from(schema.project)
    .innerJoin(schema.department, eq(schema.department.id, schema.project.departmentId))
    .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, schema.project.blockId))
    .where(and(isNull(schema.project.deletedAt), inArray(schema.project.status, ['PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION', 'DELAYED'])));
  const ids = projects.map((p) => p.projectId);
  if (ids.length === 0) return [];
  const [milestones, updates] = await Promise.all([
    db.select({projectId: schema.milestone.projectId, status: schema.milestone.status, dueDate: schema.milestone.dueDate, progressPercent: schema.milestone.progressPercent}).from(schema.milestone).where(inArray(schema.milestone.projectId, ids)),
    db.select({projectId: schema.progressUpdate.projectId, periodEnd: schema.progressUpdate.periodEnd, status: schema.progressUpdate.status, createdAt: schema.progressUpdate.createdAt}).from(schema.progressUpdate).where(inArray(schema.progressUpdate.projectId, ids)),
  ]);
  const today = todayIST();
  return projects.map((p) => {
    const ms = milestones.filter((m) => m.projectId === p.projectId);
    const ups = updates.filter((u) => u.projectId === p.projectId).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    const last = ups[0];
    const daysSinceUpdate = last ? Math.floor((Date.now() - last.createdAt.getTime()) / 86400000) : null;
    const overdue = ms.filter((m) => m.status !== 'COMPLETED' && m.dueDate < today).length;
    const atRisk = ms.filter((m) => m.status === 'AT_RISK' || m.status === 'DELAYED').length;
    const avgProgress = ms.length ? Math.round(ms.reduce((s, m) => s + m.progressPercent, 0) / ms.length) : 0;
    const flags: string[] = [];
    if (p.projectStatus === 'DELAYED') flags.push('Flagged delayed');
    if (overdue) flags.push(`${overdue} overdue milestone${overdue > 1 ? 's' : ''}`);
    if (atRisk) flags.push(`${atRisk} at risk`);
    if (daysSinceUpdate === null) flags.push('No progress report yet');
    else if (daysSinceUpdate > 45) flags.push(`No update for ${daysSinceUpdate} days`);
    if (ups.some((u) => u.status === 'SUBMITTED')) flags.push('Report awaiting review');
    const health: 'ON_TRACK' | 'WATCH' | 'CRITICAL' = p.projectStatus === 'DELAYED' || overdue > 1 ? 'CRITICAL' : flags.length ? 'WATCH' : 'ON_TRACK';
    return {...p, milestoneCount: ms.length, overdue, atRisk, avgProgress, daysSinceUpdate, lastPeriodEnd: last?.periodEnd ?? null, flags, health};
  });
}
export type HealthRow = Awaited<ReturnType<typeof projectHealth>>[number];
