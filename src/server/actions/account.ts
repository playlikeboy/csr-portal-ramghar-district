'use server';

import {revalidatePath} from 'next/cache';
import {headers} from 'next/headers';
import {eq} from 'drizzle-orm';
import {z} from 'zod';
import {getDb, schema} from '@/server/db';
import {getAuth} from '@/server/auth';
import {requireActor} from '@/server/authz';
import {limitPerHour} from '@/server/ip-limit';
import {UnauthenticatedError} from '@/server/rbac';
import {changeMyEmail} from '@/server/services/my-login';
import {audit} from '@/server/audit';
import {runAction, zOptText, type ActionResult} from '@/server/action';

const ProfileInput = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(120),
  designation: zOptText(120),
  phone: z
    .string()
    .trim()
    .max(20)
    .regex(/^[+0-9 ()-]*$/, 'Use digits, spaces and + only')
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
});

/** Update the signed-in user's own profile. Role, department and organization are never editable here. */
export async function updateMyProfile(input: unknown): Promise<ActionResult> {
  return runAction(
    ProfileInput,
    input,
    async (data) => {
      const actor = await requireActor();
      await getDb().update(schema.user).set({name: data.name, designation: data.designation, phone: data.phone}).where(eq(schema.user.id, actor.id));
      await audit(actor, {action: 'user.update_profile', targetType: 'user', targetId: actor.id, summary: 'Updated own profile'});
      return undefined;
    },
    'Profile saved.',
  );
}

const EmailInput = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address').max(200),
  password: z.string().min(1, 'Enter your current password').max(128),
});
const MAX_EMAIL_TRIES_PER_HOUR = 10;

/** Changes the signed-in user's own sign-in email. */
export async function changeMyEmailAction(input: z.input<typeof EmailInput>): Promise<ActionResult> {
  return runAction(
    EmailInput,
    input,
    async (data) => {
      const actor = await requireActor();
      const current = await getAuth().api.getSession({headers: await headers()});
      if (!current) throw new UnauthenticatedError();
      await limitPerHour(`change-email:${actor.id}`, MAX_EMAIL_TRIES_PER_HOUR, 'Too many tries in the last hour. Please try again later.');
      await changeMyEmail(actor, {...data, sessionId: current.session.id});
      revalidatePath('/account');
      return undefined;
    },
    'Email changed. Use it the next time you sign in.',
  );
}

/** Records a password change in the audit trail (the change itself is done by Better Auth). */
export async function recordPasswordChanged(): Promise<ActionResult> {
  return runAction(z.undefined(), undefined, async () => {
    const actor = await requireActor();
    await audit(actor, {action: 'user.change_password', targetType: 'user', targetId: actor.id, summary: 'Changed own password'});
    return undefined;
  });
}
