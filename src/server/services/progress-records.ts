import 'server-only';
import {and, eq} from 'drizzle-orm';
import {todayIST} from '@/lib/format';
import {UserFacingError} from '../action';
import {audit} from '../audit';
import type {Actor} from '../authz';
import {schema, withTransaction, type Tx} from '../db';
import {assertPermission} from '../rbac';
import {assertProjectOpen} from './freeze';

/* Progress that the district office enters or removes itself. Agencies report through their own workspace. */

export interface OfficeProgress {
  projectId: string;
  milestoneId: string | null;
  periodStart: string;
  periodEnd: string;
  narrative: string;
  milestoneProgressPercent: number | null;
}

const COMPLETE = 100;

/** Moves the milestone to the reported progress, as accepting an agency's report does. */
export async function applyMilestoneProgress(tx: Tx, milestoneId: string, percent: number): Promise<void> {
  const progressPercent = Math.max(0, Math.min(COMPLETE, percent));
  await tx
    .update(schema.milestone)
    .set({progressPercent, ...(progressPercent >= COMPLETE ? {status: 'COMPLETED' as const, completedAt: new Date()} : {status: 'IN_PROGRESS' as const, completedAt: null})})
    .where(eq(schema.milestone.id, milestoneId));
}

/** The office's own update needs no second review, so it counts at once. */
export async function addProgressUpdate(actor: Actor, input: OfficeProgress): Promise<void> {
  assertPermission(actor.role, 'project.edit_any');
  if (input.periodEnd < input.periodStart) throw new UserFacingError('The end date must be after the start date.');
  if (input.periodEnd > todayIST()) throw new UserFacingError('The end date cannot be in the future.');
  await withTransaction(async (tx) => {
    await assertProjectOpen(tx, input.projectId);
    const [project] = await tx.select({ref: schema.project.referenceNumber}).from(schema.project).where(eq(schema.project.id, input.projectId));
    if (input.milestoneId) {
      const [milestone] = await tx
        .select({id: schema.milestone.id, done: schema.milestone.progressPercent})
        .from(schema.milestone)
        .where(and(eq(schema.milestone.id, input.milestoneId), eq(schema.milestone.projectId, input.projectId)))
        .for('update');
      if (!milestone) throw new UserFacingError('Choose a milestone of this project.');
      // An older period entered late must not take the milestone back.
      if (input.milestoneProgressPercent !== null && input.milestoneProgressPercent < milestone.done) {
        throw new UserFacingError(`This milestone is already at ${milestone.done}%. Leave the percentage empty to record only the work.`);
      }
      if (input.milestoneProgressPercent !== null) await applyMilestoneProgress(tx, milestone.id, input.milestoneProgressPercent);
    }
    const [row] = await tx
      .insert(schema.progressUpdate)
      .values({...input, status: 'ACCEPTED', submittedBy: actor.id, reviewedBy: actor.id, reviewedAt: new Date()})
      .returning({id: schema.progressUpdate.id});
    await audit(actor, {action: 'progress.add', targetType: 'progress_update', targetId: row.id, summary: `${project.ref}: progress ${input.periodStart}–${input.periodEnd} recorded by the district office`, after: input}, tx);
  });
}

export async function deleteProgressUpdate(actor: Actor, id: string, reason: string): Promise<void> {
  assertPermission(actor.role, 'project.edit_any');
  await withTransaction(async (tx) => {
    const [update] = await tx.select().from(schema.progressUpdate).where(eq(schema.progressUpdate.id, id)).for('update');
    if (!update) throw new UserFacingError('This update is no longer in the list. Refresh the page.');
    await assertProjectOpen(tx, update.projectId);
    await tx.delete(schema.progressUpdate).where(eq(schema.progressUpdate.id, id));
    await audit(actor, {action: 'progress.delete', targetType: 'progress_update', targetId: id, summary: `Progress ${update.periodStart}–${update.periodEnd} deleted. ${reason}`, before: update, after: {reason}}, tx);
  });
}
