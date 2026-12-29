import 'server-only';
import {and, eq, like, ne} from 'drizzle-orm';
import {UserFacingError} from '../action';
import {audit} from '../audit';
import type {Actor} from '../authz';
import {getDb, schema, withTransaction} from '../db';
import {sendEmail} from '../email';
import {verifyPassword} from '../password';

const TAKEN = 'An account with this email already exists.';

async function isMyPassword(userId: string, password: string): Promise<boolean> {
  const [credential] = await getDb()
    .select({hash: schema.account.password})
    .from(schema.account)
    .where(and(eq(schema.account.userId, userId), eq(schema.account.providerId, 'credential')));
  return Boolean(credential?.hash) && verifyPassword({hash: credential.hash!, password});
}

/**
 * Changes the email the signed-in user signs in with. The current password is asked for, so a device left open
 * is not enough. Other devices are signed out, and reset links sent to the old address stop working.
 */
export async function changeMyEmail(actor: Actor, input: {email: string; password: string; sessionId: string}): Promise<void> {
  const email = input.email.trim().toLowerCase();
  if (!(await isMyPassword(actor.id, input.password))) throw new UserFacingError('The current password is incorrect.');
  if (email === actor.email) throw new UserFacingError('This is already your sign-in email.');

  await withTransaction(async (tx) => {
    const [taken] = await tx.select({id: schema.user.id}).from(schema.user).where(eq(schema.user.email, email));
    if (taken) throw new UserFacingError(TAKEN);
    await tx.update(schema.user).set({email, emailVerified: false, updatedAt: new Date()}).where(eq(schema.user.id, actor.id));
    await tx.delete(schema.session).where(and(eq(schema.session.userId, actor.id), ne(schema.session.id, input.sessionId)));
    await tx.delete(schema.verification).where(and(eq(schema.verification.value, actor.id), like(schema.verification.identifier, 'reset-password:%')));
    await audit(actor, {action: 'user.change_email', targetType: 'user', targetId: actor.id, summary: `Changed own sign-in email to ${email}`, before: {email: actor.email}, after: {email}}, tx);
  });

  await sendEmail({
    to: actor.email,
    subject: 'Your Ramgarh CSR Connect sign-in email was changed',
    text: `The sign-in email of your account was changed to ${email}.\n\nIf you did not do this, tell the District CSR Cell at once.`,
  });
}
