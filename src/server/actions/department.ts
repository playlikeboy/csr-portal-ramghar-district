'use server';

import {revalidatePath, updateTag} from 'next/cache';
import {CSR_CACHE_TAGS} from '../cache';
import {and, eq, isNull} from 'drizzle-orm';
import {z} from 'zod';
import {getDb, schema} from '../db';
import {requireActor, assertOwnDepartment} from '../authz';
import {audit} from '../audit';
import {runAction, UserFacingError, zOptText, type ActionResult} from '../action';
import {ProposalSchema, type ProposalInput} from '../project-input';
import {getProjectById, getWritableProject, nextReferenceNumber, transitionProject, uniqueSlug} from '../services/projects';
import {proposalGaps} from '../services/department';
import type {TransitionKey} from '../workflow';

/** Create or update a draft proposal. Returns the project id. */
export async function saveProposalAction(input: ProposalInput): Promise<ActionResult<{id: string}>> {
  return runAction(ProposalSchema, input, async (data) => {
    const actor = await requireActor('project.create');
    const {id, departmentId: requestedDepartmentId, ...fields} = data;
    const existing = id ? await getWritableProject(id) : null;
    if (id && !existing) throw new UserFacingError('Project not found.');
    const targetDepartmentId =
      actor.role === 'DISTRICT_CSR_NODAL_OFFICER'
        ? requestedDepartmentId || existing?.departmentId || actor.departmentId
        : actor.departmentId;
    if (!targetDepartmentId) throw new UserFacingError('Select a department for this project.');
    const [block] = await getDb()
      .select({id: schema.administrativeUnit.id})
      .from(schema.administrativeUnit)
      .where(and(eq(schema.administrativeUnit.id, data.blockId), eq(schema.administrativeUnit.unitType, 'BLOCK')));
    if (!block) throw new UserFacingError('Choose a valid block.');
    const values = {
      ...fields,
      coverImageUrl: fields.coverImageUrl || null,
      departmentId: targetDepartmentId,
      latitude: fields.latitude,
      longitude: fields.longitude,
      estimatedBudget: String(fields.estimatedBudget),
    };

    if (id && existing) {
      assertOwnDepartment(actor, existing.departmentId);
      if (existing.status !== 'DRAFT' && existing.status !== 'CHANGES_REQUESTED') {
        throw new UserFacingError('Only drafts and returned proposals can be edited.');
      }
      const slug = existing.title === fields.title ? existing.slug : await uniqueSlug(fields.title, id);
      const deptWhere = actor.role === 'DISTRICT_CSR_NODAL_OFFICER' ? [] : [eq(schema.project.departmentId, targetDepartmentId)];
      await getDb()
        .update(schema.project)
        .set({...values, slug})
        .where(and(eq(schema.project.id, id), ...deptWhere, isNull(schema.project.deletedAt)));
      await audit(actor, {action: 'project.update', targetType: 'project', targetId: id, summary: `${existing.referenceNumber}: draft updated`});
      updateTag(CSR_CACHE_TAGS.projects);
      revalidatePath(`/department/projects/${id}`);
      revalidatePath('/department/projects');
      revalidatePath('/projects');
      revalidatePath(`/projects/${slug}`);
      revalidatePath('/');
      return {id};
    }

    const newId = crypto.randomUUID();
    const referenceNumber = await nextReferenceNumber();
    const slug = await uniqueSlug(fields.title);
    await getDb()
      .insert(schema.project)
      .values({
        ...values,
        id: newId,
        referenceNumber,
        slug,
        departmentId: targetDepartmentId,
        ownerUserId: actor.id,
        createdBy: actor.id,
        status: 'DRAFT',
      });
    await getDb().insert(schema.projectStatusHistory).values({projectId: newId, fromStatus: null, toStatus: 'DRAFT', actorUserId: actor.id, actorRole: actor.role, reason: 'Proposal created'});
    await audit(actor, {action: 'project.create', targetType: 'project', targetId: newId, summary: `${referenceNumber}: ${fields.title}`});
    revalidatePath('/department/projects');
    revalidatePath('/department/dashboard');
    return {id: newId};
  }, 'Draft saved');
}

const TRANSITIONS_ALLOWED: TransitionKey[] = ['submit', 'resubmit', 'start_review', 'request_changes'];

const TransitionSchema = z.object({
  projectId: z.string().uuid(),
  key: z.enum(TRANSITIONS_ALLOWED as [TransitionKey, ...TransitionKey[]]),
  reason: zOptText(2000),
});

/** Department-side workflow moves (submit, resubmit, start review, return for changes). */
export async function deptTransitionAction(input: z.input<typeof TransitionSchema>): Promise<ActionResult<{to: string; label: string}>> {
  return runAction(TransitionSchema, input, async (data) => {
    const actor = await requireActor();
    const p = await getProjectById(data.projectId);
    if (!p) throw new UserFacingError('Project not found.');
    assertOwnDepartment(actor, p.departmentId);
    if (data.key === 'submit' || data.key === 'resubmit') {
      const missing = proposalGaps(p);
      if (missing.length) throw new UserFacingError(`Complete these before submitting: ${missing.join(', ')}.`);
    }
    const res = await transitionProject(actor, data.projectId, data.key, {reason: data.reason});
    updateTag(CSR_CACHE_TAGS.projects);
    revalidatePath(`/department/projects/${data.projectId}`);
    revalidatePath('/department/projects');
    revalidatePath('/department/reviews');
    revalidatePath('/department/dashboard');
    revalidatePath('/projects');
    revalidatePath('/');
    return {to: res.to, label: res.label};
  }, 'Status updated');
}
