import 'server-only';
import {and, count, desc, eq, inArray, isNull, like} from 'drizzle-orm';
import {getDb, schema, withTransaction} from '../db';
import type {ProjectStatus} from '../db/schema';
import type {Actor} from '../authz';
import {assertOwnDepartment} from '../authz';
import {audit} from '../audit';
import {notifyRoles, notifyUsers} from '../notifications';
import {WorkflowError, validateTransition, PUBLIC_STATUSES, type TransitionKey, type TransitionContext} from '../workflow';
import {can, ForbiddenError} from '../rbac';
import {assertNotFrozen} from './freeze';

export async function getProjectById(id: string) {
  const [p] = await getDb()
    .select()
    .from(schema.project)
    .where(and(eq(schema.project.id, id), isNull(schema.project.deletedAt)));
  return p ?? null;
}

/** For every service that writes project data: the project, or null when missing. Throws when it is frozen. */
export async function getWritableProject(id: string) {
  const p = await getProjectById(id);
  if (p) await assertNotFrozen('project', p.id);
  return p;
}

/** Can this actor read this (possibly unpublished) project? Server-side read guard. */
export function canReadProject(actor: Actor | null, p: {status: ProjectStatus; departmentId: string}): boolean {
  if (PUBLIC_STATUSES.includes(p.status)) return true;
  if (!actor) return false;
  if (can(actor.role, 'project.view_internal')) return true;
  if (can(actor.role, 'project.view_department') && actor.departmentId === p.departmentId) return true;
  return false;
}

export async function buildTransitionContext(actor: Actor, p: {id: string; departmentId: string}): Promise<TransitionContext> {
  const db = getDb();
  const [[partnerships], [milestones], deptRec] = await Promise.all([
    db
      .select({n: count()})
      .from(schema.partnership)
      .where(and(eq(schema.partnership.projectId, p.id), inArray(schema.partnership.status, ['ACTIVE', 'COMPLETED']))),
    db.select({n: count()}).from(schema.milestone).where(eq(schema.milestone.projectId, p.id)),
    latestDepartmentRecommendation(p.id),
  ]);
  return {
    role: actor.role,
    actorDepartmentId: actor.departmentId,
    projectDepartmentId: p.departmentId,
    hasFormalPartnership: (partnerships?.n ?? 0) > 0,
    hasMilestones: (milestones?.n ?? 0) > 0,
    hasDepartmentRecommendation: deptRec,
  };
}

/** True when the most recent department-level review after the last submission is a RECOMMEND. */
async function latestDepartmentRecommendation(projectId: string): Promise<boolean> {
  const db = getDb();
  const [lastSubmit] = await db
    .select({at: schema.projectStatusHistory.createdAt})
    .from(schema.projectStatusHistory)
    .where(and(eq(schema.projectStatusHistory.projectId, projectId), eq(schema.projectStatusHistory.toStatus, 'SUBMITTED')))
    .orderBy(desc(schema.projectStatusHistory.createdAt))
    .limit(1);
  const [lastReview] = await db
    .select({decision: schema.projectReview.decision, at: schema.projectReview.decidedAt})
    .from(schema.projectReview)
    .where(and(eq(schema.projectReview.projectId, projectId), eq(schema.projectReview.reviewLevel, 'DEPARTMENT'), inArray(schema.projectReview.decision, ['RECOMMEND', 'RETURN'])))
    .orderBy(desc(schema.projectReview.decidedAt))
    .limit(1);
  return Boolean(lastReview && lastReview.decision === 'RECOMMEND' && (!lastSubmit || lastReview.at >= lastSubmit.at));
}

/**
 * The only way a project status changes. Validates role, state, reason/reference and guards,
 * then writes status, history, review record and audit event in one transaction, and notifies.
 */
export async function transitionProject(
  actor: Actor,
  projectId: string,
  key: TransitionKey,
  input: {reason?: string | null; reference?: string | null},
) {
  const p = await getWritableProject(projectId);
  if (!p) throw new WorkflowError('Project not found.');
  if (key === 'submit' || key === 'resubmit' || key === 'start_review') assertOwnDepartment(actor, p.departmentId);
  const ctx = await buildTransitionContext(actor, p);
  const {rule, to} = validateTransition(p.status, key, ctx, input);

  const now = new Date();
  const patch: Partial<typeof schema.project.$inferInsert> = {status: to};
  if (key === 'approve_for_listing') {
    patch.approvalReference = input.reference ?? null;
    patch.approvedAt = now;
    patch.approvedBy = actor.id;
  }
  if (key === 'publish') patch.publishedAt = now;

  await withTransaction(async (tx) => {
    // Optimistic concurrency: only move from the status we validated against.
    const updated = await tx
      .update(schema.project)
      .set(patch)
      .where(and(eq(schema.project.id, p.id), eq(schema.project.status, p.status)))
      .returning({id: schema.project.id});
    if (updated.length === 0) throw new WorkflowError('This project was changed by someone else. Refresh and try again.');
    await tx.insert(schema.projectStatusHistory).values({
      projectId: p.id,
      fromStatus: p.status,
      toStatus: to,
      actorUserId: actor.id,
      actorRole: actor.role,
      reason: input.reason ?? null,
      reference: input.reference ?? null,
    });
    const reviewMap: Partial<Record<TransitionKey, {level: 'DEPARTMENT' | 'NODAL' | 'COMPETENT_AUTHORITY'; decision: 'RECOMMEND' | 'RETURN' | 'APPROVE' | 'REJECT'}>> = {
      recommend: {level: 'NODAL', decision: 'RECOMMEND'},
      approve_for_listing: {level: 'COMPETENT_AUTHORITY', decision: 'APPROVE'},
      reject: {level: 'COMPETENT_AUTHORITY', decision: 'REJECT'},
      request_changes: {
        level: actor.role.startsWith('DEPARTMENT_') ? 'DEPARTMENT' : actor.role === 'COMPETENT_AUTHORITY' ? 'COMPETENT_AUTHORITY' : 'NODAL',
        decision: 'RETURN',
      },
    };
    const rv = reviewMap[key];
    if (rv) {
      await tx.insert(schema.projectReview).values({
        projectId: p.id,
        reviewLevel: rv.level,
        reviewerUserId: actor.id,
        decision: rv.decision,
        comments: input.reason ?? null,
        isInternal: false,
        decisionReference: input.reference ?? null,
      });
    }
    await audit(actor, {action: `project.${key}`, targetType: 'project', targetId: p.id, summary: `${p.referenceNumber}: ${p.status} → ${to}`, before: {status: p.status}, after: {status: to, reason: input.reason, reference: input.reference}}, tx);
  });

  await notifyForTransition(p, key, to, input.reason ?? undefined);
  return {from: p.status, to, label: rule.label};
}

async function notifyForTransition(p: typeof schema.project.$inferSelect, key: TransitionKey, to: ProjectStatus, reason?: string) {
  const href = `/admin/projects/${p.id}`;
  const deptHref = `/department/projects/${p.id}`;
  const t = `${p.referenceNumber} · ${p.title}`;
  switch (key) {
    case 'submit':
    case 'resubmit':
      await notifyRoles(['DEPARTMENT_REVIEWER'], {event: 'PROJECT_SUBMITTED', title: `Proposal submitted: ${t}`, href: deptHref}, {departmentId: p.departmentId});
      await notifyRoles(['DISTRICT_CSR_NODAL_OFFICER'], {event: 'PROJECT_SUBMITTED', title: `New proposal: ${t}`, href});
      break;
    case 'request_changes':
      await notifyRoles(['DEPARTMENT_SUBMITTER'], {event: 'CHANGES_REQUESTED', title: `Changes requested: ${t}`, body: reason, href: deptHref}, {departmentId: p.departmentId});
      if (p.ownerUserId) await notifyUsers([p.ownerUserId], {event: 'CHANGES_REQUESTED', title: `Changes requested: ${t}`, body: reason, href: deptHref});
      break;
    case 'recommend':
      await notifyRoles(['COMPETENT_AUTHORITY'], {event: 'DECISION_RECORDED', title: `Awaiting your decision: ${t}`, body: reason, href});
      break;
    case 'approve_for_listing':
    case 'reject':
      await notifyRoles(['DISTRICT_CSR_NODAL_OFFICER'], {event: 'DECISION_RECORDED', title: `Decision recorded (${to === 'REJECTED' ? 'not approved' : 'approved for listing'}): ${t}`, href});
      await notifyRoles(['DEPARTMENT_SUBMITTER', 'DEPARTMENT_REVIEWER'], {event: 'DECISION_RECORDED', title: `Decision recorded: ${t}`, href: deptHref}, {departmentId: p.departmentId});
      break;
    case 'publish':
      await notifyRoles(['DEPARTMENT_SUBMITTER', 'DEPARTMENT_REVIEWER'], {event: 'PROJECT_PUBLISHED', title: `Published to directory: ${t}`, href: `/projects/${p.slug}`}, {departmentId: p.departmentId});
      break;
    case 'mark_delayed':
      await notifyRoles(['DISTRICT_CSR_NODAL_OFFICER', 'COMPETENT_AUTHORITY'], {event: 'PROJECT_DELAYED', title: `Project delayed: ${t}`, body: reason, href});
      break;
    case 'complete':
      await notifyRoles(['DISTRICT_CSR_NODAL_OFFICER', 'COMPETENT_AUTHORITY'], {event: 'PROJECT_COMPLETED', title: `Project completed: ${t}`, href});
      break;
    default:
      break;
  }
}

/** Department-level verification record (does not change status; enables nodal recommendation). */
export async function recordDepartmentReview(actor: Actor, projectId: string, decision: 'RECOMMEND' | 'COMMENT', comments: string) {
  if (!can(actor.role, 'project.review_department')) throw new ForbiddenError();
  const p = await getWritableProject(projectId);
  if (!p) throw new WorkflowError('Project not found.');
  assertOwnDepartment(actor, p.departmentId);
  if (p.status !== 'UNDER_REVIEW') throw new WorkflowError('Department verification is recorded while the proposal is under review.');
  if (!comments.trim()) throw new WorkflowError('Add verification remarks.');
  await withTransaction(async (tx) => {
    await tx.insert(schema.projectReview).values({projectId, reviewLevel: 'DEPARTMENT', reviewerUserId: actor.id, decision, comments, isInternal: true});
    await audit(actor, {action: `project.department_${decision.toLowerCase()}`, targetType: 'project', targetId: projectId, summary: `${p.referenceNumber}: department ${decision.toLowerCase()}`}, tx);
  });
  if (decision === 'RECOMMEND') {
    await notifyRoles(['DISTRICT_CSR_NODAL_OFFICER'], {event: 'REVIEW_ASSIGNED', title: `Department verified: ${p.referenceNumber} · ${p.title}`, body: 'Ready for nodal recommendation.', href: `/admin/projects/${p.id}`});
  }
}

/** Nodal officer assigns a department reviewer. */
export async function assignReviewer(actor: Actor, projectId: string, reviewerUserId: string) {
  if (!can(actor.role, 'project.assign_reviewer')) throw new ForbiddenError();
  const p = await getWritableProject(projectId);
  if (!p) throw new WorkflowError('Project not found.');
  const [r] = await getDb().select().from(schema.user).where(eq(schema.user.id, reviewerUserId));
  if (!r || r.role !== 'DEPARTMENT_REVIEWER' || r.departmentId !== p.departmentId || !r.isActive) {
    throw new WorkflowError('Choose an active reviewer from the responsible department.');
  }
  await getDb().update(schema.project).set({reviewerUserId}).where(eq(schema.project.id, projectId));
  await audit(actor, {action: 'project.assign_reviewer', targetType: 'project', targetId: projectId, summary: `${p.referenceNumber}: reviewer ${r.name}`});
  await notifyUsers([reviewerUserId], {event: 'REVIEW_ASSIGNED', title: `Review assigned: ${p.referenceNumber} · ${p.title}`, href: `/department/projects/${p.id}`});
}

/** Internal comment visible only to internal roles. */
export async function addInternalComment(actor: Actor, projectId: string, comments: string) {
  if (!can(actor.role, 'project.comment_internal')) throw new ForbiddenError();
  const p = await getWritableProject(projectId);
  if (!p) throw new WorkflowError('Project not found.');
  assertOwnDepartment(actor, p.departmentId);
  const level = actor.role.startsWith('DEPARTMENT_') ? 'DEPARTMENT' : actor.role === 'COMPETENT_AUTHORITY' ? 'COMPETENT_AUTHORITY' : 'NODAL';
  await getDb().insert(schema.projectReview).values({projectId, reviewLevel: level, reviewerUserId: actor.id, decision: 'COMMENT', comments, isInternal: true});
  await audit(actor, {action: 'project.comment', targetType: 'project', targetId: projectId, summary: `${p.referenceNumber}: internal comment`});
}

/** Next human-readable reference: RGH-CSR-YYYY-NNNN */
export async function nextReferenceNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const [row] = await getDb().select({n: count()}).from(schema.project);
  return `RGH-CSR-${year}-${String((row?.n ?? 0) + 1).padStart(4, '0')}`;
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .slice(0, 80);
}

/** A web address for this title that no other project uses. */
export async function uniqueSlug(title: string, excludeId?: string | null) {
  const base = slugify(title) || 'project';
  const rows = await getDb()
    .select({slug: schema.project.slug, id: schema.project.id})
    .from(schema.project)
    .where(like(schema.project.slug, `${base}%`));
  const taken = new Set(rows.filter((r) => r.id !== excludeId).map((r) => r.slug));
  if (!taken.has(base)) return base;
  for (let i = 2; i < 500; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`;
  return `${base}-${crypto.randomUUID().slice(0, 6)}`;
}
