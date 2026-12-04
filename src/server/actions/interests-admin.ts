'use server';

import {revalidatePath} from 'next/cache';
import {z} from 'zod';
import {requireActor} from '../authz';
import {runAction, zDate, zOptDate, zOptText, zRequired, zUuid} from '../action';
import {assignInterest, logInterestActivity, setInterestStatus} from '../services/partnerships';
import {schema} from '../db';

const revalidate = (id: string) => {
  revalidatePath('/admin/partner-interests');
  revalidatePath(`/admin/partner-interests/${id}`);
};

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
