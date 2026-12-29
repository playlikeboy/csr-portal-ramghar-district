'use server';

import {z} from 'zod';
import {runAction, zOptText, zRequired, zUuid, type ActionResult} from '../action';
import {requireActor} from '../authz';
import {FinanceRecordSchema, ProjectRecordSchema, type FinanceRecordInput, type ProjectRecordInput} from '../project-input';
import {revalidateFundViews, revalidateProjectViews} from '../revalidate';
import {deleteMilestone} from '../services/milestones';
import {approveProjectNow, deleteFinanceRecord, deleteProject, freezeProject, saveFinanceRecord, unfreezeProject, updateProjectRecord} from '../services/project-admin';
import {getProjectById} from '../services/projects';

const reason = zRequired('Reason', 500);

export async function updateProjectRecordAction(input: ProjectRecordInput): Promise<ActionResult<{id: string}>> {
  return runAction(ProjectRecordSchema, input, async (d) => {
    const actor = await requireActor('project.edit_any');
    const saved = await updateProjectRecord(actor, d);
    revalidateProjectViews(saved.id, [saved.slug, saved.previousSlug]);
    return {id: saved.id};
  }, 'Project saved.');
}

const WithReason = z.object({id: zUuid, reason});

export async function deleteProjectAction(input: z.input<typeof WithReason>): Promise<ActionResult<undefined>> {
  return runAction(WithReason, input, async (d) => {
    const actor = await requireActor('project.delete');
    const p = await deleteProject(actor, d.id, d.reason);
    revalidateProjectViews(p.id, [p.slug]);
    revalidateFundViews();
    return undefined;
  }, 'Project deleted.');
}

const Approval = z.object({id: zUuid, reference: zOptText(160)});

export async function approveProjectNowAction(input: z.input<typeof Approval>): Promise<ActionResult<undefined>> {
  return runAction(Approval, input, async (d) => {
    const actor = await requireActor('project.decide');
    const p = await approveProjectNow(actor, d);
    revalidateProjectViews(p.id, [p.slug]);
    return undefined;
  }, 'Project approved. It is live now.');
}

export async function freezeProjectAction(input: z.input<typeof WithReason>): Promise<ActionResult<undefined>> {
  return runAction(WithReason, input, async (d) => {
    const actor = await requireActor('project.freeze');
    const p = await freezeProject(actor, d.id, d.reason);
    revalidateProjectViews(p.id, [p.slug]);
    return undefined;
  }, 'Project frozen. Its data is now read-only.');
}

const OnlyId = z.object({id: zUuid});

export async function unfreezeProjectAction(input: z.input<typeof OnlyId>): Promise<ActionResult<undefined>> {
  return runAction(OnlyId, input, async (d) => {
    const actor = await requireActor('project.freeze');
    const p = await unfreezeProject(actor, d.id);
    revalidateProjectViews(p.id, [p.slug]);
    return undefined;
  }, 'Project unfrozen. It can be edited again.');
}

export async function saveFinanceRecordAction(input: FinanceRecordInput): Promise<ActionResult<undefined>> {
  return runAction(FinanceRecordSchema, input, async (d) => {
    const actor = await requireActor('project.edit_any');
    const p = await saveFinanceRecord(actor, d);
    revalidateProjectViews(p.id, [p.slug]);
    revalidateFundViews();
    return undefined;
  }, 'Money record saved.');
}

const ChildWithReason = z.object({id: zUuid, projectId: zUuid, reason});

export async function deleteFinanceRecordAction(input: z.input<typeof ChildWithReason>): Promise<ActionResult<undefined>> {
  return runAction(ChildWithReason, input, async (d) => {
    const actor = await requireActor('project.edit_any');
    const p = await deleteFinanceRecord(actor, d);
    revalidateProjectViews(p.id, [p.slug]);
    revalidateFundViews();
    return undefined;
  }, 'Money record deleted.');
}

export async function deleteMilestoneAction(input: z.input<typeof OnlyId>): Promise<ActionResult<undefined>> {
  return runAction(OnlyId, input, async (d) => {
    const actor = await requireActor('project.edit_any');
    const {projectId} = await deleteMilestone(actor, d.id);
    const p = await getProjectById(projectId);
    if (p) revalidateProjectViews(p.id, [p.slug]);
    return undefined;
  }, 'Milestone deleted.');
}
