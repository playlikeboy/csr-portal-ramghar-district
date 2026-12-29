import 'server-only';
import {and, desc, eq, inArray, isNull, sql} from 'drizzle-orm';
import {alias} from 'drizzle-orm/pg-core';
import {getDb, schema} from '@/server/db';

/** Everything the admin project work-item page needs, loaded in parallel. */
export async function loadProjectWorkItem(id: string) {
  const db = getDb();
  const owner = alias(schema.user, 'owner');
  const reviewer = alias(schema.user, 'reviewer');
  const approver = alias(schema.user, 'approver');
  const [row] = await db
    .select({
      project: schema.project,
      departmentName: schema.department.name,
      blockName: schema.administrativeUnit.name,
      ownerName: owner.name,
      reviewerName: reviewer.name,
      approverName: approver.name,
    })
    .from(schema.project)
    .innerJoin(schema.department, eq(schema.department.id, schema.project.departmentId))
    .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, schema.project.blockId))
    .leftJoin(owner, eq(owner.id, schema.project.ownerUserId))
    .leftJoin(reviewer, eq(reviewer.id, schema.project.reviewerUserId))
    .leftJoin(approver, eq(approver.id, schema.project.approvedBy))
    .where(and(eq(schema.project.id, id), isNull(schema.project.deletedAt)));
  if (!row) return null;

  const uploader = alias(schema.user, 'uploader');
  const submitter = alias(schema.user, 'submitter');
  const [milestones, updates, interests, partnerships, financials, indicators, audits, docUploaders] = await Promise.all([
    db.select().from(schema.milestone).where(eq(schema.milestone.projectId, id)).orderBy(schema.milestone.sortOrder, schema.milestone.dueDate),
    db
      .select({u: schema.progressUpdate, submitterName: submitter.name, orgName: schema.organization.displayName})
      .from(schema.progressUpdate)
      .leftJoin(submitter, eq(submitter.id, schema.progressUpdate.submittedBy))
      .leftJoin(schema.organization, eq(schema.organization.id, schema.progressUpdate.organizationId))
      .where(eq(schema.progressUpdate.projectId, id))
      .orderBy(desc(schema.progressUpdate.periodEnd)),
    db
      .select({i: schema.partnerInterest, orgName: schema.organization.displayName, legalName: schema.organization.legalName, contactName: schema.user.name})
      .from(schema.partnerInterest)
      .innerJoin(schema.organization, eq(schema.organization.id, schema.partnerInterest.organizationId))
      .leftJoin(schema.user, eq(schema.user.id, schema.partnerInterest.contactUserId))
      .where(eq(schema.partnerInterest.projectId, id))
      .orderBy(desc(schema.partnerInterest.createdAt)),
    db.select().from(schema.partnership).where(eq(schema.partnership.projectId, id)).orderBy(desc(schema.partnership.effectiveDate)),
    db
      .select({f: schema.financialReport, orgName: schema.organization.displayName})
      .from(schema.financialReport)
      .leftJoin(schema.organization, eq(schema.organization.id, schema.financialReport.organizationId))
      .where(eq(schema.financialReport.projectId, id))
      .orderBy(desc(schema.financialReport.periodEnd)),
    db.select().from(schema.impactIndicator).where(eq(schema.impactIndicator.projectId, id)),
    db
      .select({a: schema.auditEvent, actorName: schema.user.name})
      .from(schema.auditEvent)
      .leftJoin(schema.user, eq(schema.user.id, schema.auditEvent.actorUserId))
      .where(and(eq(schema.auditEvent.targetType, 'project'), eq(schema.auditEvent.targetId, id)))
      .orderBy(desc(schema.auditEvent.createdAt))
      .limit(100),
    db
      .select({id: schema.document.id, uploaderName: uploader.name})
      .from(schema.document)
      .leftJoin(uploader, eq(uploader.id, schema.document.uploadedBy))
      .where(eq(schema.document.projectId, id)),
  ]);

  const parties = partnerships.length
    ? await db
        .select({partnershipId: schema.partnershipParty.partnershipId, partyRole: schema.partnershipParty.partyRole, orgId: schema.organization.id, orgName: schema.organization.displayName, legalName: schema.organization.legalName})
        .from(schema.partnershipParty)
        .innerJoin(schema.organization, eq(schema.organization.id, schema.partnershipParty.organizationId))
        .where(inArray(schema.partnershipParty.partnershipId, partnerships.map((p) => p.id)))
    : [];
  const observations = indicators.length
    ? await db
        .select()
        .from(schema.impactObservation)
        .where(inArray(schema.impactObservation.indicatorId, indicators.map((i) => i.id)))
        .orderBy(desc(schema.impactObservation.periodEnd))
    : [];

  return {
    ...row,
    milestones,
    updates,
    interests,
    partnerships: partnerships.map((p) => ({...p, parties: parties.filter((x) => x.partnershipId === p.id)})),
    financials,
    indicators: indicators.map((i) => ({...i, observations: observations.filter((o) => o.indicatorId === i.id)})),
    audits,
    uploaderNames: Object.fromEntries(docUploaders.map((d) => [d.id, d.uploaderName])),
  };
}

/** Companies and agencies that can own a milestone or report money. */
export async function listPartnerOrganisations() {
  return getDb()
    .select({
      id: schema.organization.id,
      kind: schema.organization.kind,
      name: sql<string>`coalesce(${schema.organization.displayName}, ${schema.organization.legalName})`,
    })
    .from(schema.organization)
    .where(isNull(schema.organization.deletedAt))
    .orderBy(schema.organization.legalName);
}
