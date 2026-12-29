import 'server-only';
import {and, desc, eq, inArray, isNull} from 'drizzle-orm';
import {getDb, schema, withTransaction} from '../db';
import type {Actor} from '../authz';
import {audit} from '../audit';
import {can, ForbiddenError} from '../rbac';
import {UserFacingError} from '../action';
import {notifyRoles} from '../notifications';
import {countProjectsByOrganization, listOrganizationProjects} from './organization-projects';
import {depositsOf} from './partner-funds';

export type OrgKind = (typeof schema.orgKindEnum.enumValues)[number];
export type VerificationStatus = (typeof schema.verificationStatusEnum.enumValues)[number];
export type OrgRow = typeof schema.organization.$inferSelect;

/**
 * All organizations of a kind (district scale: tens to low hundreds of records), with per-org
 * interest / partnership counts for the registry table. Filtering & faceting happen in the page.
 */
export async function listOrganizationsWithStats(kind: OrgKind) {
  const db = getDb();
  const orgs = await db
    .select()
    .from(schema.organization)
    .where(and(eq(schema.organization.kind, kind), isNull(schema.organization.deletedAt)))
    .orderBy(schema.organization.legalName);
  if (orgs.length === 0) return [];
  const ids = orgs.map((o) => o.id);
  const [interests, parties, members, projectCounts] = await Promise.all([
    db
      .select({orgId: schema.partnerInterest.organizationId, status: schema.partnerInterest.status})
      .from(schema.partnerInterest)
      .innerJoin(schema.project, eq(schema.project.id, schema.partnerInterest.projectId))
      .where(and(inArray(schema.partnerInterest.organizationId, ids), isNull(schema.project.deletedAt))),
    db
      .select({orgId: schema.partnershipParty.organizationId, status: schema.partnership.status})
      .from(schema.partnershipParty)
      .innerJoin(schema.partnership, eq(schema.partnership.id, schema.partnershipParty.partnershipId))
      .innerJoin(schema.project, eq(schema.project.id, schema.partnership.projectId))
      .where(and(inArray(schema.partnershipParty.organizationId, ids), isNull(schema.project.deletedAt))),
    db.select({orgId: schema.organizationMember.organizationId}).from(schema.organizationMember).where(inArray(schema.organizationMember.organizationId, ids)),
    countProjectsByOrganization(),
  ]);
  return orgs.map((o) => ({
    ...o,
    projectCount: projectCounts.get(o.id) ?? 0,
    interestCount: interests.filter((i) => i.orgId === o.id).length,
    openInterestCount: interests.filter((i) => i.orgId === o.id && !['CONVERTED', 'CLOSED'].includes(i.status)).length,
    partnershipCount: parties.filter((p) => p.orgId === o.id).length,
    activePartnershipCount: parties.filter((p) => p.orgId === o.id && p.status === 'ACTIVE').length,
    memberCount: members.filter((m) => m.orgId === o.id).length,
  }));
}

export async function getOrganizationDetail(id: string) {
  const db = getDb();
  const [org] = await db
    .select()
    .from(schema.organization)
    .where(and(eq(schema.organization.id, id), isNull(schema.organization.deletedAt)));
  if (!org) return null;
  const [members, interests, partnerships, verifier, history, projects, depositsTotal] = await Promise.all([
    db
      .select({
        id: schema.user.id,
        name: schema.user.name,
        email: schema.user.email,
        designation: schema.user.designation,
        isActive: schema.user.isActive,
        memberRole: schema.organizationMember.memberRole,
        isAuthorizedContact: schema.organizationMember.isAuthorizedContact,
        lastLoginAt: schema.user.lastLoginAt,
      })
      .from(schema.organizationMember)
      .innerJoin(schema.user, eq(schema.user.id, schema.organizationMember.userId))
      .where(eq(schema.organizationMember.organizationId, id)),
    db
      .select({
        id: schema.partnerInterest.id,
        status: schema.partnerInterest.status,
        createdAt: schema.partnerInterest.createdAt,
        indicativeAmount: schema.partnerInterest.indicativeAmount,
        projectId: schema.project.id,
        projectTitle: schema.project.title,
        projectRef: schema.project.referenceNumber,
        isDemo: schema.partnerInterest.isDemo,
      })
      .from(schema.partnerInterest)
      .innerJoin(schema.project, eq(schema.project.id, schema.partnerInterest.projectId))
      .where(and(eq(schema.partnerInterest.organizationId, id), isNull(schema.project.deletedAt)))
      .orderBy(desc(schema.partnerInterest.createdAt)),
    db
      .select({
        id: schema.partnership.id,
        status: schema.partnership.status,
        agreementReference: schema.partnership.agreementReference,
        effectiveDate: schema.partnership.effectiveDate,
        partyRole: schema.partnershipParty.partyRole,
        projectId: schema.project.id,
        projectTitle: schema.project.title,
        projectRef: schema.project.referenceNumber,
        isDemo: schema.partnership.isDemo,
      })
      .from(schema.partnershipParty)
      .innerJoin(schema.partnership, eq(schema.partnership.id, schema.partnershipParty.partnershipId))
      .innerJoin(schema.project, eq(schema.project.id, schema.partnership.projectId))
      .where(and(eq(schema.partnershipParty.organizationId, id), isNull(schema.project.deletedAt))),
    org.verifiedBy ? db.select({name: schema.user.name}).from(schema.user).where(eq(schema.user.id, org.verifiedBy)) : Promise.resolve([]),
    db
      .select({
        id: schema.auditEvent.id,
        action: schema.auditEvent.action,
        summary: schema.auditEvent.summary,
        createdAt: schema.auditEvent.createdAt,
        actorName: schema.user.name,
      })
      .from(schema.auditEvent)
      .leftJoin(schema.user, eq(schema.user.id, schema.auditEvent.actorUserId))
      .where(and(eq(schema.auditEvent.targetType, 'organization'), eq(schema.auditEvent.targetId, id)))
      .orderBy(desc(schema.auditEvent.createdAt))
      .limit(20),
    listOrganizationProjects(id),
    depositsOf(id),
  ]);
  return {org, members, interests, partnerships, verifierName: verifier[0]?.name ?? null, history, projects, depositsTotal};
}

/**
 * Records a human due-diligence outcome. Never automatic: a reviewer must state the source checked.
 */
export async function verifyOrganization(actor: Actor, id: string, input: {status: VerificationStatus; source: string; notes?: string | null}) {
  if (!can(actor.role, 'org.verify')) throw new ForbiddenError();
  const [org] = await getDb().select().from(schema.organization).where(eq(schema.organization.id, id));
  if (!org) throw new UserFacingError('Organization not found.');
  if ((input.status === 'VERIFIED' || input.status === 'REJECTED') && !input.source.trim()) {
    throw new UserFacingError('Record the source / evidence checked for this decision.');
  }
  const verified = input.status === 'VERIFIED';
  const patch = {
    verificationStatus: input.status,
    verificationSource: input.source.trim() || null,
    verificationNotes: input.notes?.trim() || null,
    verifiedAt: verified ? new Date() : null,
    verifiedBy: verified ? actor.id : null,
  };
  await withTransaction(async (tx) => {
    await tx.update(schema.organization).set(patch).where(eq(schema.organization.id, id));
    await audit(
      actor,
      {
        action: 'organization.verify',
        targetType: 'organization',
        targetId: id,
        summary: `${org.legalName}: ${org.verificationStatus} → ${input.status}`,
        before: {verificationStatus: org.verificationStatus, verificationSource: org.verificationSource},
        after: {verificationStatus: input.status, verificationSource: patch.verificationSource, notes: patch.verificationNotes},
      },
      tx,
    );
  });
  const kindPath = org.kind === 'CORPORATE' ? '/corporate/profile' : '/agency/profile';
  await notifyRoles(
    ['CORPORATE_USER', 'IMPLEMENTING_AGENCY_USER'],
    {
      event: 'ORG_VERIFIED',
      title: `Verification status updated: ${input.status.replace('_', ' ').toLowerCase()}`,
      body: input.notes?.trim() || `Your organization's verification status is now ${input.status.toLowerCase()}.`,
      href: kindPath,
    },
    {organizationId: id},
  );
}
