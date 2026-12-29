import 'server-only';
import {and, eq} from 'drizzle-orm';
import {getDb, schema} from '../db';
import type {Actor} from '../authz';
import {assertOwnDepartment} from '../authz';
import {audit} from '../audit';
import {can, ForbiddenError} from '../rbac';
import {UserFacingError} from '../action';
import {isOrganizationProject} from './organization-projects';
import {getWritableProject} from './projects';

export type MilestoneStatus = (typeof schema.milestoneStatusEnum.enumValues)[number];

async function assertCanManage(actor: Actor, projectId: string) {
  if (!can(actor.role, 'milestone.manage')) throw new ForbiddenError();
  const p = await getWritableProject(projectId);
  if (!p) throw new UserFacingError('Project not found.');
  assertOwnDepartment(actor, p.departmentId);
  return p;
}

/** On a project added directly, naming an organisation opens the project to it. Only the district decides that. */
async function assertMayName(actor: Actor, p: {id: string; isHistorical: boolean}, organizationId: string): Promise<void> {
  if (!p.isHistorical || can(actor.role, 'project.edit_any')) return;
  if (await isOrganizationProject(organizationId, p.id)) return;
  throw new UserFacingError('Only the nodal officer can add an organization to this project.');
}

export async function listMilestones(projectId: string) {
  return getDb().select().from(schema.milestone).where(eq(schema.milestone.projectId, projectId)).orderBy(schema.milestone.sortOrder, schema.milestone.dueDate);
}

export async function createMilestone(
  actor: Actor,
  input: {projectId: string; title: string; deliverable?: string | null; dueDate: string; ownerOrganizationId?: string | null},
) {
  const p = await assertCanManage(actor, input.projectId);
  if (input.ownerOrganizationId) await assertMayName(actor, p, input.ownerOrganizationId);
  const existing = await listMilestones(p.id);
  const [row] = await getDb()
    .insert(schema.milestone)
    .values({
      projectId: p.id,
      title: input.title,
      deliverable: input.deliverable ?? null,
      dueDate: input.dueDate,
      ownerOrganizationId: input.ownerOrganizationId ?? null,
      sortOrder: existing.length,
    })
    .returning();
  await audit(actor, {action: 'milestone.create', targetType: 'project', targetId: p.id, summary: `${p.referenceNumber}: milestone “${input.title}” due ${input.dueDate}`});
  return row;
}

export async function updateMilestone(
  actor: Actor,
  id: string,
  patch: {title?: string; deliverable?: string | null; dueDate?: string; status?: MilestoneStatus; progressPercent?: number},
) {
  const [m] = await getDb().select().from(schema.milestone).where(eq(schema.milestone.id, id));
  if (!m) throw new UserFacingError('Milestone not found.');
  const p = await assertCanManage(actor, m.projectId);
  const next = {...patch} as Partial<typeof schema.milestone.$inferInsert>;
  if (patch.progressPercent !== undefined) next.progressPercent = Math.max(0, Math.min(100, Math.round(patch.progressPercent)));
  if (patch.status === 'COMPLETED') {
    next.completedAt = m.completedAt ?? new Date();
    next.progressPercent = 100;
  } else if (patch.status) {
    next.completedAt = null;
  }
  await getDb()
    .update(schema.milestone)
    .set(next)
    .where(and(eq(schema.milestone.id, id), eq(schema.milestone.projectId, p.id)));
  await audit(actor, {action: 'milestone.update', targetType: 'project', targetId: p.id, summary: `${p.referenceNumber}: milestone “${m.title}” updated`, before: m, after: next});
}

/** Removes a milestone entered by mistake. One that partners have reported against must stay. */
export async function deleteMilestone(actor: Actor, id: string): Promise<{projectId: string}> {
  if (!can(actor.role, 'project.edit_any')) throw new ForbiddenError();
  const [m] = await getDb().select().from(schema.milestone).where(eq(schema.milestone.id, id));
  if (!m) throw new UserFacingError('Milestone not found.');
  const p = await assertCanManage(actor, m.projectId);
  const [report] = await getDb().select({id: schema.progressUpdate.id}).from(schema.progressUpdate).where(eq(schema.progressUpdate.milestoneId, id)).limit(1);
  if (report) throw new UserFacingError('Progress reports are linked to this milestone, so it cannot be deleted. Edit it instead.');
  await getDb()
    .delete(schema.milestone)
    .where(and(eq(schema.milestone.id, id), eq(schema.milestone.projectId, p.id)));
  await audit(actor, {action: 'milestone.delete', targetType: 'project', targetId: p.id, summary: `${p.referenceNumber}: milestone “${m.title}” deleted`, before: m});
  return {projectId: p.id};
}
