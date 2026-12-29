import 'server-only';
import {and, asc, desc, eq} from 'drizzle-orm';
import {alias} from 'drizzle-orm/pg-core';
import {getDb, schema} from '@/server/db';
import type {Actor} from '@/server/authz';
import {getFreeze} from '@/server/services/freeze';
import {buildTransitionContext} from '@/server/services/projects';
import {availableTransitions, STATUS_META} from '@/server/workflow';
import type {TransitionOption} from './transition-panel';
import type {HistoryRow, ReviewRow} from './history';
import {can} from '@/server/rbac';

/** Workflow actions the actor may see for this project (computed server-side, re-validated on submit). */
export async function getTransitionOptions(actor: Actor, p: {id: string; departmentId: string; status: (typeof schema.project.$inferSelect)['status']}): Promise<TransitionOption[]> {
  if (await getFreeze('project', p.id)) return [];
  const ctx = await buildTransitionContext(actor, p);
  return availableTransitions(p.status, ctx).map((t) => ({
    key: t.key,
    label: t.label,
    to: t.to,
    toLabel: STATUS_META[t.to].label,
    tone: t.tone,
    requiresReason: t.requiresReason,
    requiresReference: t.requiresReference,
    blockedReason: t.blockedReason,
  }));
}

export async function getStatusHistory(projectId: string): Promise<HistoryRow[]> {
  const rows = await getDb()
    .select({
      id: schema.projectStatusHistory.id,
      fromStatus: schema.projectStatusHistory.fromStatus,
      toStatus: schema.projectStatusHistory.toStatus,
      actorName: schema.user.name,
      actorRole: schema.projectStatusHistory.actorRole,
      userRole: schema.user.role,
      reason: schema.projectStatusHistory.reason,
      reference: schema.projectStatusHistory.reference,
      createdAt: schema.projectStatusHistory.createdAt,
    })
    .from(schema.projectStatusHistory)
    .leftJoin(schema.user, eq(schema.user.id, schema.projectStatusHistory.actorUserId))
    .where(eq(schema.projectStatusHistory.projectId, projectId))
    .orderBy(desc(schema.projectStatusHistory.createdAt));
  return rows.map((r) => ({...r, actorRole: r.actorRole ?? r.userRole ?? null}));
}

/** Review records; internal comments are only returned to roles that may see internal records. */
export async function getReviewThread(actor: Actor | null, projectId: string): Promise<ReviewRow[]> {
  const reviewer = alias(schema.user, 'reviewer');
  const rows = await getDb()
    .select({
      id: schema.projectReview.id,
      reviewLevel: schema.projectReview.reviewLevel,
      decision: schema.projectReview.decision,
      comments: schema.projectReview.comments,
      isInternal: schema.projectReview.isInternal,
      decisionReference: schema.projectReview.decisionReference,
      decidedAt: schema.projectReview.decidedAt,
      reviewerName: reviewer.name,
    })
    .from(schema.projectReview)
    .leftJoin(reviewer, eq(reviewer.id, schema.projectReview.reviewerUserId))
    .where(eq(schema.projectReview.projectId, projectId))
    .orderBy(desc(schema.projectReview.decidedAt));
  const seesInternal = actor && (can(actor.role, 'project.view_internal') || can(actor.role, 'project.view_department'));
  return seesInternal ? rows : rows.filter((r) => !r.isInternal);
}

export async function getDepartmentReviewers(departmentId: string) {
  return getDb()
    .select({id: schema.user.id, name: schema.user.name})
    .from(schema.user)
    .where(and(eq(schema.user.departmentId, departmentId), eq(schema.user.role, 'DEPARTMENT_REVIEWER'), eq(schema.user.isActive, true)))
    .orderBy(asc(schema.user.name));
}
