'use server';
/**
 * Server actions for the project workflow. Shared by admin and department workspaces.
 * Every action re-checks the actor and permission on the server; the UI only mirrors it.
 */
import {revalidatePath, updateTag} from 'next/cache';
import {CSR_CACHE_TAGS} from '../cache';
import {z} from 'zod';
import {requireActor} from '../authz';
import {runAction, type ActionResult} from '../action';
import {addInternalComment, assignReviewer, recordDepartmentReview, transitionProject} from '../services/projects';
import {TRANSITIONS, type TransitionKey} from '../workflow';

const transitionKeys = TRANSITIONS.map((t) => t.key) as [TransitionKey, ...TransitionKey[]];

function revalidateProject(projectId: string) {
  revalidatePath(`/admin/projects/${projectId}`);
  revalidatePath('/admin/projects');
  revalidatePath('/admin/projects/review');
  revalidatePath('/admin/dashboard');
  revalidatePath(`/department/projects/${projectId}`);
  revalidatePath('/department/projects');
  revalidatePath('/department/dashboard');
  updateTag(CSR_CACHE_TAGS.projects);
  updateTag(CSR_CACHE_TAGS.stats);
  updateTag(CSR_CACHE_TAGS.seo);
  revalidatePath('/sitemap.xml');
  revalidatePath('/projects');
}

const TransitionInput = z.object({
  projectId: z.string().uuid(),
  key: z.enum(transitionKeys),
  reason: z.string().trim().max(4000).optional().nullable(),
  reference: z.string().trim().max(200).optional().nullable(),
});

export async function transitionProjectAction(
  projectId: string,
  key: TransitionKey,
  reason?: string | null,
  reference?: string | null,
): Promise<ActionResult<{from: string; to: string; label: string}>> {
  return runAction(TransitionInput, {projectId, key, reason, reference}, async (d) => {
    const actor = await requireActor();
    const res = await transitionProject(actor, d.projectId, d.key, {reason: d.reason ?? null, reference: d.reference ?? null});
    revalidateProject(d.projectId);
    return res;
  });
}

const AssignInput = z.object({projectId: z.string().uuid(), reviewerUserId: z.string().min(1).max(64)});

export async function assignReviewerAction(projectId: string, reviewerUserId: string): Promise<ActionResult<undefined>> {
  return runAction(
    AssignInput,
    {projectId, reviewerUserId},
    async (d) => {
      const actor = await requireActor('project.assign_reviewer');
      await assignReviewer(actor, d.projectId, d.reviewerUserId);
      revalidateProject(d.projectId);
      return undefined;
    },
    'Reviewer assigned and notified.',
  );
}

const CommentInput = z.object({projectId: z.string().uuid(), comments: z.string().trim().min(2, 'Write a comment').max(4000)});

export async function addCommentAction(projectId: string, comments: string): Promise<ActionResult<undefined>> {
  return runAction(
    CommentInput,
    {projectId, comments},
    async (d) => {
      const actor = await requireActor('project.comment_internal');
      await addInternalComment(actor, d.projectId, d.comments);
      revalidateProject(d.projectId);
      return undefined;
    },
    'Internal comment added.',
  );
}

const DeptReviewInput = z.object({
  projectId: z.string().uuid(),
  decision: z.enum(['RECOMMEND', 'COMMENT']),
  comments: z.string().trim().min(2, 'Add verification remarks').max(4000),
});

export async function departmentReviewAction(projectId: string, decision: 'RECOMMEND' | 'COMMENT', comments: string): Promise<ActionResult<undefined>> {
  return runAction(
    DeptReviewInput,
    {projectId, decision, comments},
    async (d) => {
      const actor = await requireActor('project.review_department');
      await recordDepartmentReview(actor, d.projectId, d.decision, d.comments);
      revalidateProject(d.projectId);
      return undefined;
    },
    decision === 'RECOMMEND' ? 'Department verification recorded. The nodal officer has been notified.' : 'Remark recorded.',
  );
}
