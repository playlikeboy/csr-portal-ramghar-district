import 'server-only';
import {and, desc, eq, isNull} from 'drizzle-orm';
import {NO_FINANCE, latestFinanceByProject} from '@/lib/latest-finance';
import {diffRecord} from '@/lib/record-diff';
import {UserFacingError} from '../action';
import {audit} from '../audit';
import type {Actor} from '../authz';
import {getDb, schema, withTransaction, type Tx} from '../db';
import type {FinanceRecord, ProjectRecord} from '../project-input';
import {assertPermission} from '../rbac';
import {APPROVABLE_STATUSES, PUBLIC_STATUSES} from '../workflow';
import {lockLedgerIfDirect, settleDirectRelease} from './direct-release';
import {assertNotFrozen, clearFreeze, projectIsFrozen, storeFreeze} from './freeze';
import {notifyForTransition, uniqueSlug} from './projects';

/*
 * Corrections a district officer makes to a project outside the normal workflow: edit, delete, freeze and
 * unfreeze, plus its money records. Every change is written to the audit trail with the earlier values.
 */

export interface ProjectRef {
  id: string;
  slug: string;
  referenceNumber: string;
}

/** The projects changed most recently, for the control panel. */
export async function listRecentProjects(limit: number) {
  return getDb()
    .select({
      id: schema.project.id,
      referenceNumber: schema.project.referenceNumber,
      title: schema.project.title,
      status: schema.project.status,
      blockName: schema.administrativeUnit.name,
      estimatedBudget: schema.project.estimatedBudget,
      approvedBudget: schema.project.approvedBudget,
      isHistorical: schema.project.isHistorical,
      isFrozen: projectIsFrozen,
    })
    .from(schema.project)
    .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, schema.project.blockId))
    .where(isNull(schema.project.deletedAt))
    .orderBy(desc(schema.project.updatedAt))
    .limit(limit);
}
export type RecentProject = Awaited<ReturnType<typeof listRecentProjects>>[number];

/** Locks the project row so that a freeze and an edit can never cross each other. */
async function lockProject(tx: Tx, id: string) {
  const [p] = await tx
    .select()
    .from(schema.project)
    .where(and(eq(schema.project.id, id), isNull(schema.project.deletedAt)))
    .for('update');
  if (!p) throw new UserFacingError('Project not found.');
  return p;
}

export async function lockWritableProject(tx: Tx, id: string) {
  const p = await lockProject(tx, id);
  await assertNotFrozen('project', p.id, tx);
  return p;
}

const toMoney = (value: number | null) => (value === null ? null : String(value));
const refOf = (p: ProjectRef): ProjectRef => ({id: p.id, slug: p.slug, referenceNumber: p.referenceNumber});

/** Saves a corrected project. Returns the old and new address, because both public pages need a refresh. */
export async function updateProjectRecord(actor: Actor, input: ProjectRecord): Promise<ProjectRef & {previousSlug: string}> {
  assertPermission(actor.role, 'project.edit_any');
  const {id, loadedAt, ...fields} = input;
  const db = getDb();
  const [[block], [department]] = await Promise.all([
    db
      .select({id: schema.administrativeUnit.id})
      .from(schema.administrativeUnit)
      .where(and(eq(schema.administrativeUnit.id, fields.blockId), eq(schema.administrativeUnit.unitType, 'BLOCK'))),
    db.select({id: schema.department.id}).from(schema.department).where(eq(schema.department.id, fields.departmentId)),
  ]);
  if (!block) throw new UserFacingError('Choose a valid block.');
  if (!department) throw new UserFacingError('Choose a valid department.');
  const freshSlug = await uniqueSlug(fields.title, id);

  return withTransaction(async (tx) => {
    const p = await lockWritableProject(tx, id);
    if (p.updatedAt.toISOString() !== loadedAt) throw new UserFacingError('Someone changed this project after you opened it. Reload the page, then make your change again.');
    // A public project keeps its address, so links already shared go on working.
    const slug = PUBLIC_STATUSES.includes(p.status) || p.title === fields.title ? p.slug : freshSlug;
    const next = {
      ...fields,
      estimatedBudget: String(fields.estimatedBudget),
      approvedBudget: toMoney(fields.approvedBudget),
      slug,
    };
    const changes = diffRecord(p, next);
    if (changes.fields.length === 0) return {...refOf(p), previousSlug: p.slug};
    await tx.update(schema.project).set(next).where(eq(schema.project.id, p.id));
    await audit(
      actor,
      {
        action: 'project.edit',
        targetType: 'project',
        targetId: p.id,
        summary: `${p.referenceNumber}: ${changes.fields.length} field(s) edited`,
        before: changes.before,
        after: changes.after,
      },
      tx,
    );
    return {...refOf(p), slug, previousSlug: p.slug};
  });
}

/** Hides a project and its records everywhere. The rows stay in the database, so the audit trail stays complete. */
export async function deleteProject(actor: Actor, id: string, reason: string): Promise<ProjectRef> {
  assertPermission(actor.role, 'project.delete');
  return withTransaction(async (tx) => {
    const ledger = await lockLedgerIfDirect(tx, id);
    const p = await lockWritableProject(tx, id);
    const [sanction] = await tx
      .select({reference: schema.csrFundAllocation.allocationReference})
      .from(schema.csrFundAllocation)
      .where(eq(schema.csrFundAllocation.projectId, p.id))
      .limit(1);
    if (sanction) {
      throw new UserFacingError(`Money is sanctioned to this project (${sanction.reference}). Delete that sanction under Funds first.`);
    }
    if (ledger) await settleDirectRelease(tx, actor, ledger, p, {from: Number(ledger.entry?.amount ?? 0), to: 0});
    await tx.update(schema.project).set({deletedAt: new Date()}).where(eq(schema.project.id, p.id));
    await audit(
      actor,
      {action: 'project.delete', targetType: 'project', targetId: p.id, summary: `${p.referenceNumber}: “${p.title}” deleted. ${reason}`, before: p, after: {reason}},
      tx,
    );
    return refOf(p);
  });
}

/** Approves a proposal at any stage and puts it on the public site, without the department and review steps. */
export async function approveProjectNow(actor: Actor, input: {id: string; reference: string | null}): Promise<ProjectRef> {
  assertPermission(actor.role, 'project.decide');
  assertPermission(actor.role, 'project.publish');
  const approved = await withTransaction(async (tx) => {
    const p = await lockWritableProject(tx, input.id);
    if (!APPROVABLE_STATUSES.includes(p.status)) throw new UserFacingError('This project is already approved or closed.');
    const now = new Date();
    const next = {
      status: 'PUBLISHED' as const,
      approvedBudget: p.approvedBudget ?? p.estimatedBudget,
      approvalReference: input.reference ?? p.approvalReference,
      approvedAt: p.approvedAt ?? now,
      approvedBy: p.approvedBy ?? actor.id,
      publishedAt: now,
    };
    await tx.update(schema.project).set(next).where(eq(schema.project.id, p.id));
    await tx.insert(schema.projectStatusHistory).values({
      projectId: p.id,
      fromStatus: p.status,
      toStatus: next.status,
      actorUserId: actor.id,
      actorRole: actor.role,
      reason: 'Approved and published by the district office.',
      reference: next.approvalReference,
    });
    await tx.insert(schema.projectReview).values({
      projectId: p.id,
      reviewLevel: 'NODAL',
      reviewerUserId: actor.id,
      decision: 'APPROVE',
      isInternal: false,
      decisionReference: next.approvalReference,
    });
    await audit(
      actor,
      {
        action: 'project.approve_now',
        targetType: 'project',
        targetId: p.id,
        summary: `${p.referenceNumber}: ${p.status} → ${next.status}`,
        before: {status: p.status, approvedBudget: p.approvedBudget},
        after: {status: next.status, approvedBudget: next.approvedBudget, approvalReference: next.approvalReference},
      },
      tx,
    );
    return p;
  });
  await notifyForTransition(approved, 'publish', 'PUBLISHED');
  return refOf(approved);
}

export async function freezeProject(actor: Actor, id: string, reason: string): Promise<ProjectRef> {
  assertPermission(actor.role, 'project.freeze');
  return withTransaction(async (tx) => {
    const p = await lockProject(tx, id);
    const info = await storeFreeze(tx, actor, 'project', p.id, reason);
    await audit(actor, {action: 'project.freeze', targetType: 'project', targetId: p.id, summary: `${p.referenceNumber}: frozen. ${reason}`, after: info}, tx);
    return refOf(p);
  });
}

export async function unfreezeProject(actor: Actor, id: string): Promise<ProjectRef> {
  assertPermission(actor.role, 'project.freeze');
  return withTransaction(async (tx) => {
    const p = await lockProject(tx, id);
    const info = await clearFreeze(tx, 'project', p.id);
    await audit(actor, {action: 'project.unfreeze', targetType: 'project', targetId: p.id, summary: `${p.referenceNumber}: unfrozen`, before: info}, tx);
    return refOf(p);
  });
}

type FinanceStatus = (typeof schema.financialReport.$inferSelect)['status'];

/** A record is verified only while it carries a verified amount. */
function financeStatus(verified: number | null, current: FinanceStatus | null): FinanceStatus {
  if (verified !== null) return 'VERIFIED';
  return current === null || current === 'VERIFIED' ? 'SUBMITTED' : current;
}

/** The released total in the records the district filed. What a partner reports never moves the district fund. */
async function releasedByDistrict(tx: Tx, projectId: string): Promise<number> {
  const rows = await tx
    .select({report: schema.financialReport})
    .from(schema.financialReport)
    .leftJoin(schema.user, eq(schema.user.id, schema.financialReport.submittedBy))
    .where(and(eq(schema.financialReport.projectId, projectId), isNull(schema.user.organizationId)));
  return (latestFinanceByProject(rows.map((r) => r.report)).get(projectId) ?? NO_FINANCE).released;
}

/** Adds or corrects one money record of a project. */
export async function saveFinanceRecord(actor: Actor, input: FinanceRecord): Promise<ProjectRef> {
  assertPermission(actor.role, 'project.edit_any');
  const {id, projectId, ...fields} = input;
  if (fields.organizationId) {
    const [org] = await getDb().select({id: schema.organization.id}).from(schema.organization).where(eq(schema.organization.id, fields.organizationId));
    if (!org) throw new UserFacingError('Choose a valid organisation.');
  }
  return withTransaction(async (tx) => {
    const ledger = await lockLedgerIfDirect(tx, projectId);
    const p = await lockWritableProject(tx, projectId);
    const [current] = id
      ? await tx
          .select()
          .from(schema.financialReport)
          .where(and(eq(schema.financialReport.id, id), eq(schema.financialReport.projectId, p.id)))
          .for('update')
      : [];
    if (id && !current) throw new UserFacingError('Money record not found.');
    const values = {
      ...fields,
      organizationId: fields.organizationId ?? null,
      csrCommitment: toMoney(fields.csrCommitment),
      fundsReleased: toMoney(fields.fundsReleased),
      expenditureReported: toMoney(fields.expenditureReported),
      expenditureVerified: toMoney(fields.expenditureVerified),
      otherSchemeFunding: toMoney(fields.otherSchemeFunding),
      status: financeStatus(fields.expenditureVerified, current?.status ?? null),
    };
    const changes = diffRecord(current ?? {}, values);
    if (current && changes.fields.length === 0) return refOf(p);
    const from = await releasedByDistrict(tx, p.id);
    const review = values.status === 'VERIFIED' ? {reviewedBy: actor.id, reviewedAt: new Date()} : {};
    if (current) await tx.update(schema.financialReport).set({...values, ...review}).where(eq(schema.financialReport.id, current.id));
    else await tx.insert(schema.financialReport).values({...values, ...review, projectId: p.id, submittedBy: actor.id});
    if (ledger) await settleDirectRelease(tx, actor, ledger, p, {from, to: await releasedByDistrict(tx, p.id)});
    await audit(
      actor,
      {
        action: current ? 'financial.edit' : 'financial.create',
        targetType: 'project',
        targetId: p.id,
        summary: `${p.referenceNumber}: money record ${values.periodStart}–${values.periodEnd} ${current ? 'edited' : 'added'}`,
        before: current ? changes.before : undefined,
        after: changes.after,
      },
      tx,
    );
    return refOf(p);
  });
}

export async function deleteFinanceRecord(actor: Actor, input: {id: string; projectId: string; reason: string}): Promise<ProjectRef> {
  assertPermission(actor.role, 'project.edit_any');
  return withTransaction(async (tx) => {
    const ledger = await lockLedgerIfDirect(tx, input.projectId);
    const p = await lockWritableProject(tx, input.projectId);
    const from = await releasedByDistrict(tx, p.id);
    const [removed] = await tx
      .delete(schema.financialReport)
      .where(and(eq(schema.financialReport.id, input.id), eq(schema.financialReport.projectId, p.id)))
      .returning();
    if (!removed) throw new UserFacingError('Money record not found.');
    if (ledger) await settleDirectRelease(tx, actor, ledger, p, {from, to: await releasedByDistrict(tx, p.id)});
    await audit(
      actor,
      {
        action: 'financial.delete',
        targetType: 'project',
        targetId: p.id,
        summary: `${p.referenceNumber}: money record ${removed.periodStart}–${removed.periodEnd} deleted. ${input.reason}`,
        before: removed,
        after: {reason: input.reason},
      },
      tx,
    );
    return refOf(p);
  });
}
