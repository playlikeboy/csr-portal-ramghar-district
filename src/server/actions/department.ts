'use server';

import {revalidatePath, updateTag} from 'next/cache';
import {CSR_CACHE_TAGS} from '../cache';
import {and, eq, isNull, like} from 'drizzle-orm';
import {z} from 'zod';
import {getDb, schema} from '../db';
import {READINESS, SECTORS} from '../db/schema';
import {requireActor, assertOwnDepartment} from '../authz';
import {audit} from '../audit';
import {runAction, UserFacingError, zOptDate, zOptText, zRequired, type ActionResult} from '../action';
import {getProjectById, nextReferenceNumber, slugify, transitionProject} from '../services/projects';
import {proposalGaps} from '../services/department';
import type {TransitionKey} from '../workflow';

const optNum = (max: number) =>
  z
    .union([z.literal(''), z.null(), z.undefined(), z.coerce.number().min(0).max(max)])
    .transform((v) => (v === '' || v === null || v === undefined ? null : Number(v)));

/** All proposal fields. departmentId is never accepted from input — it comes from the signed-in user. */
const ProposalSchema = z.object({
  id: z.string().uuid().optional().nullable(),
  departmentId: z.string().uuid().optional().nullable(),
  title: zRequired('Project title', 200).refine((v) => v.length >= 8, 'Use a descriptive title (at least 8 characters)'),
  sector: z.enum(SECTORS, {message: 'Choose a sector'}),
  subsector: zOptText(120),
  readinessStatus: z.enum(READINESS).default('CONCEPT'),
  needStatement: zRequired('Need statement', 5000),
  objectives: zOptText(5000),
  proposedIntervention: zOptText(5000),
  description: zOptText(8000),
  blockId: z.string().uuid({message: 'Choose a block'}),
  panchayat: zOptText(120),
  village: zOptText(120),
  locationDescription: zOptText(500),
  latitude: optNum(90).refine((v) => v === null || (v >= 23 && v <= 24.2), 'Latitude must be within Ramgarh district (≈23.3–24.0)'),
  longitude: optNum(180).refine((v) => v === null || (v >= 85 && v <= 86.2), 'Longitude must be within Ramgarh district (≈85.1–86.0)'),
  isLocationSensitive: z.coerce.boolean().default(false),
  targetBeneficiaries: optNum(10_000_000),
  beneficiaryDefinition: zOptText(1000),
  beneficiaryMethodology: zOptText(2000),
  estimatedBudget: z.coerce.number({message: 'Enter the estimated cost'}).min(1000, 'Estimated cost must be at least ₹1,000').max(1e11),
  estimateDate: zOptDate,
  durationMonths: optNum(120),
  startDate: zOptDate,
  expectedCompletionDate: zOptDate,
  expectedOutputs: zOptText(4000),
  expectedOutcomes: zOptText(4000),
  environmentalConsiderations: zOptText(4000),
  operationMaintenancePlan: zOptText(4000),
  schemeConvergence: zOptText(4000),
  coverImageUrl: zOptText(500).refine(
    (v) => v === null || v.startsWith('/') || v.startsWith('https://'),
    'Cover image URL must start with / or https://',
  ),
});
export type ProposalInput = z.input<typeof ProposalSchema>;

async function uniqueSlug(title: string, excludeId?: string | null) {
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

/** Create or update a draft proposal. Returns the project id. */
export async function saveProposalAction(input: ProposalInput): Promise<ActionResult<{id: string}>> {
  return runAction(ProposalSchema, input, async (data) => {
    const actor = await requireActor('project.create');
    const {id, departmentId: requestedDepartmentId, ...fields} = data;
    const existing = id ? await getProjectById(id) : null;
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
