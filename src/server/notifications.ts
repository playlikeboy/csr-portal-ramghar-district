import 'server-only';
import {and, eq, inArray} from 'drizzle-orm';
import {getDb, schema} from './db';
import type {Role} from './db/schema';
import {isEmailConfigured, sendEmail} from './email';

export const NOTIFICATION_EVENTS = {
  PROJECT_SUBMITTED: 'New project submission',
  REVIEW_ASSIGNED: 'Review assignment',
  CHANGES_REQUESTED: 'Clarification requested',
  DECISION_RECORDED: 'Approval decision recorded',
  PROJECT_PUBLISHED: 'Project published',
  INTEREST_RECEIVED: 'Corporate interest received',
  INTEREST_UPDATED: 'Interest follow-up updated',
  PARTNERSHIP_RECORDED: 'New partnership record',
  MILESTONE_DUE: 'Milestone due',
  PROGRESS_SUBMITTED: 'Progress report submitted',
  PROGRESS_RETURNED: 'Progress report returned',
  PROGRESS_ACCEPTED: 'Progress report accepted',
  PROJECT_DELAYED: 'Project delayed',
  PROJECT_COMPLETED: 'Project completed',
  ORG_VERIFIED: 'Organization verification updated',
  FINANCIAL_SUBMITTED: 'Financial report submitted',
  PARTNER_FUND_SUBMITTED: 'CSR partner fund remittance submitted',
  PARTNER_FUND_REVIEWED: 'CSR partner fund submission reviewed',
} as const;
export type NotificationEvent = keyof typeof NOTIFICATION_EVENTS;

export interface NotifyInput {
  event: NotificationEvent;
  title: string;
  body?: string;
  href?: string;
}

/**
 * Creates in-app notifications and attempts email. Email status is stored honestly per notification:
 * NOT_CONFIGURED when no provider is set, SENT / FAILED otherwise.
 */
export async function notifyUsers(userIds: string[], input: NotifyInput) {
  const ids = [...new Set(userIds.filter(Boolean))];
  if (ids.length === 0) return;
  const db = getDb();
  const configured = isEmailConfigured();
  const rows = await db
    .insert(schema.notification)
    .values(
      ids.map((userId) => ({
        userId,
        eventType: input.event,
        title: input.title,
        body: input.body ?? null,
        href: input.href ?? null,
        emailStatus: configured ? ('QUEUED' as const) : ('NOT_CONFIGURED' as const),
      })),
    )
    .returning({id: schema.notification.id, userId: schema.notification.userId});

  if (!configured) return;
  const users = await db.select({id: schema.user.id, email: schema.user.email}).from(schema.user).where(inArray(schema.user.id, ids));
  await Promise.all(
    rows.map(async (r) => {
      const u = users.find((x) => x.id === r.userId);
      if (!u) return;
      const res = await sendEmail({
        to: u.email,
        subject: `[Ramgarh CSR Connect] ${input.title}`,
        text: `${input.body ?? input.title}${input.href ? `\n\nOpen: ${process.env.APP_URL ?? ''}${input.href}` : ''}`,
      });
      await db
        .update(schema.notification)
        .set({emailStatus: res.status, emailError: res.error ?? null})
        .where(eq(schema.notification.id, r.id));
    }),
  );
}

/** Notify every active user holding one of these roles (optionally scoped to a department or organization). */
export async function notifyRoles(
  roles: Role[],
  input: NotifyInput,
  scope?: {departmentId?: string | null; organizationId?: string | null},
) {
  const conds = [inArray(schema.user.role, roles), eq(schema.user.isActive, true)];
  if (scope?.departmentId) conds.push(eq(schema.user.departmentId, scope.departmentId));
  if (scope?.organizationId) conds.push(eq(schema.user.organizationId, scope.organizationId));
  const users = await getDb()
    .select({id: schema.user.id})
    .from(schema.user)
    .where(and(...conds));
  await notifyUsers(
    users.map((u) => u.id),
    input,
  );
}
