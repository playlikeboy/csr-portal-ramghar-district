'use server';

import {and, eq, isNull} from 'drizzle-orm';
import {z} from 'zod';
import {getDb, schema} from '@/server/db';
import {requireActor} from '@/server/authz';
import {runAction, toActionError, type ActionResult} from '@/server/action';

/** Mark one notification as read. Scoped to the signed-in user's own notifications. */
export async function markNotificationRead(id: string): Promise<ActionResult> {
  return runAction(z.string().uuid(), id, async (nid) => {
    const actor = await requireActor();
    await getDb()
      .update(schema.notification)
      .set({readAt: new Date()})
      .where(and(eq(schema.notification.id, nid), eq(schema.notification.userId, actor.id)));
    return undefined;
  });
}

/** Mark all of the signed-in user's unread notifications as read. */
export async function markAllNotificationsRead(): Promise<ActionResult> {
  try {
    const actor = await requireActor();
    await getDb()
      .update(schema.notification)
      .set({readAt: new Date()})
      .where(and(eq(schema.notification.userId, actor.id), isNull(schema.notification.readAt)));
    return {ok: true, data: undefined};
  } catch (err) {
    return toActionError(err);
  }
}
