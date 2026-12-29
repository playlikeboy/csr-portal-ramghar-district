'use server';

import {runAction, type ActionResult} from '../action';
import {requireActor} from '../authz';
import {DirectProjectSchema, DirectProjectUpdateSchema, type DirectProjectInput, type DirectProjectUpdateInput} from '../direct-project-input';
import {revalidateFundViews, revalidateProjectViews} from '../revalidate';
import {createDirectProject, updateDirectProject} from '../services/direct-projects';

export async function createDirectProjectAction(input: DirectProjectInput): Promise<ActionResult<{id: string}>> {
  return runAction(DirectProjectSchema, input, async (d) => {
    const actor = await requireActor('legacy.manage');
    const p = await createDirectProject(actor, d);
    revalidateProjectViews(p.id, [p.slug]);
    revalidateFundViews();
    return {id: p.id};
  }, 'Project added. It is live now.');
}

export async function updateDirectProjectAction(input: DirectProjectUpdateInput): Promise<ActionResult<{id: string}>> {
  return runAction(DirectProjectUpdateSchema, input, async (d) => {
    const actor = await requireActor('legacy.manage');
    const p = await updateDirectProject(actor, d);
    revalidateProjectViews(p.id, [p.slug]);
    revalidateFundViews();
    return {id: p.id};
  }, 'Project saved.');
}
