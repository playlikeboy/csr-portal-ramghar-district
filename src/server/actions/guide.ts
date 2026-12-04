'use server';

import {eq} from 'drizzle-orm';
import {getDb, schema} from '@/server/db';
import {requireActor} from '@/server/authz';
import {toActionError, type ActionResult} from '@/server/action';

/** Remember that the signed-in user has seen (or dismissed) the onboarding guide. */
export async function markGuideSeen(seen = true): Promise<ActionResult> {
  try {
    const actor = await requireActor();
    await getDb().update(schema.user).set({hasSeenGuide: seen}).where(eq(schema.user.id, actor.id));
    return {ok: true, data: undefined};
  } catch (err) {
    return toActionError(err);
  }
}
