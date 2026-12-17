'use server';

import {revalidatePath, updateTag} from 'next/cache';
import {CSR_CACHE_TAGS} from '../cache';
import {z} from 'zod';
import {requireActor} from '../authz';
import {runAction, zDate, zOptText, zRequired, zUuid} from '../action';
import {createMilestone, updateMilestone} from '../services/milestones';
import {schema} from '../db';

function revalidateProject(projectId: string) {
  updateTag(CSR_CACHE_TAGS.projects);
  updateTag(CSR_CACHE_TAGS.stats);
  revalidatePath(`/admin/projects/${projectId}`);
  revalidatePath(`/department/projects/${projectId}`);
  revalidatePath('/admin/monitoring');
  revalidatePath('/department/monitoring');
}

const CreateSchema = z.object({
  projectId: zUuid,
  title: zRequired('Milestone title', 200),
  deliverable: zOptText(1000),
  dueDate: zDate,
  ownerOrganizationId: z
    .string()
    .uuid()
    .optional()
    .nullable()
    .or(z.literal('').transform(() => null)),
});
export async function createMilestoneAction(input: z.input<typeof CreateSchema>) {
  return runAction(
    CreateSchema,
    input,
    async (d) => {
      const actor = await requireActor('milestone.manage');
      const row = await createMilestone(actor, {...d, ownerOrganizationId: d.ownerOrganizationId ?? null});
      revalidateProject(d.projectId);
      return {id: row.id};
    },
    'Milestone added.',
  );
}

const UpdateSchema = z.object({
  milestoneId: zUuid,
  projectId: zUuid,
  title: z.string().trim().min(1).max(200).optional(),
  deliverable: zOptText(1000).optional(),
  dueDate: zDate.optional(),
  status: z.enum(schema.milestoneStatusEnum.enumValues).optional(),
  progressPercent: z.coerce.number().min(0).max(100).optional(),
});
export async function updateMilestoneAction(input: z.input<typeof UpdateSchema>) {
  return runAction(
    UpdateSchema,
    input,
    async (d) => {
      const actor = await requireActor('milestone.manage');
      const {milestoneId, projectId, ...patch} = d;
      await updateMilestone(actor, milestoneId, patch);
      revalidateProject(projectId);
    },
    'Milestone updated.',
  );
}
