'use server';

import {revalidatePath, updateTag} from 'next/cache';
import {z} from 'zod';
import {requireActor} from '../authz';
import {runAction, zDate, zOptDate, zOptMoney, zOptText, zRequired, zUuid} from '../action';
import {CSR_CACHE_TAGS} from '../cache';
import {addInterest, deleteInterest, editInterest} from '../services/partner-records';
import {assignInterest, logInterestActivity, setInterestStatus} from '../services/partnerships';
import {schema} from '../db';

const revalidate = (id: string) => {
  revalidatePath('/admin/partner-interests');
  revalidatePath(`/admin/partner-interests/${id}`);
};

const interestTerms = {
  interestScope: zRequired('What the company wants to support', 2000),
  proposedSupport: zOptText(2000),
  indicativeAmount: zOptMoney,
  nextAction: zOptText(500),
  nextActionDue: zOptDate,
};

const AddSchema = z.object({projectId: z.uuid('Choose a project'), organizationId: z.uuid('Choose a company'), ...interestTerms});
/** An interest that reached the office by phone, letter or meeting. */
export async function addInterestAction(input: z.input<typeof AddSchema>) {
  return runAction(
    AddSchema,
    input,
    async (d) => {
      const actor = await requireActor('interest.manage');
      const added = await addInterest(actor, d);
      updateTag(CSR_CACHE_TAGS.projects);
      revalidate(added.id);
      return added;
    },
    'Interest added.',
  );
}

const EditSchema = z.object({interestId: zUuid, loadedAt: z.string().max(40), ...interestTerms});
export async function editInterestAction(input: z.input<typeof EditSchema>) {
  return runAction(
    EditSchema,
    input,
    async ({interestId, loadedAt, ...terms}): Promise<undefined> => {
      const actor = await requireActor('interest.manage');
      await editInterest(actor, interestId, loadedAt, terms);
      revalidate(interestId);
    },
    'Changes saved.',
  );
}

const DeleteSchema = z.object({interestId: zUuid, reason: zRequired('Reason', 500)});
export async function deleteInterestAction(input: z.input<typeof DeleteSchema>) {
  return runAction(
    DeleteSchema,
    input,
    async (d): Promise<undefined> => {
      const actor = await requireActor('interest.manage');
      await deleteInterest(actor, d.interestId, d.reason);
      revalidate(d.interestId);
    },
    'Interest deleted.',
  );
}

const AssignSchema = z.object({interestId: zUuid, assignedUserId: z.string().min(1, 'Choose an officer'), nextAction: zOptText(500), nextActionDue: zOptDate});
export async function assignInterestAction(input: z.input<typeof AssignSchema>) {
  return runAction(
    AssignSchema,
    input,
    async (d) => {
      const actor = await requireActor('interest.manage');
      await assignInterest(actor, d.interestId, d.assignedUserId, d.nextAction, d.nextActionDue);
      revalidate(d.interestId);
    },
    'Follow-up officer assigned.',
  );
}

const ActivitySchema = z.object({
  interestId: zUuid,
  activityType: z.enum(['MEETING', 'CALL', 'NOTE', 'SITE_VISIT']),
  occurredOn: zDate,
  participants: zOptText(500),
  summary: zRequired('Summary', 3000),
  nextAction: zOptText(500),
  nextActionDue: zOptDate,
});
export async function logInterestActivityAction(input: z.input<typeof ActivitySchema>) {
  return runAction(
    ActivitySchema,
    input,
    async (d) => {
      const actor = await requireActor('interest.manage');
      await logInterestActivity(actor, d.interestId, d);
      revalidate(d.interestId);
    },
    'Activity logged.',
  );
}

const StatusSchema = z.object({interestId: zUuid, status: z.enum(schema.interestStatusEnum.enumValues), note: z.string().trim().max(1000).default('')});
export async function setInterestStatusAction(input: z.input<typeof StatusSchema>) {
  return runAction(
    StatusSchema,
    input,
    async (d) => {
      const actor = await requireActor('interest.manage');
      await setInterestStatus(actor, d.interestId, d.status, d.note);
      revalidate(d.interestId);
    },
    'Status updated.',
  );
}
