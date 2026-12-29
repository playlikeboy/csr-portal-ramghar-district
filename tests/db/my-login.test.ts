import {and, eq, like} from 'drizzle-orm';
import {beforeAll, describe, expect, it, vi} from 'vitest';
import type {Actor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {sendEmail} from '@/server/email';
import {createUser, setUserActive} from '@/server/services/accounts';
import {changeMyEmail} from '@/server/services/my-login';
import {actorFor} from './fixtures';

vi.mock('@/server/email', () => ({isEmailConfigured: () => false, sendEmail: vi.fn(async () => ({status: 'NOT_CONFIGURED'}))}));

const TAG = `ml-${Date.now()}`;
const PASSWORD = 'Correct-Horse-9';
const OLD = `${TAG}-old@example.test`;
const NEW = `${TAG}-new@example.test`;

let admin: Actor;
let me: Actor;
let here: string;

const emailNow = async () => (await getDb().select({email: schema.user.email}).from(schema.user).where(eq(schema.user.id, me.id)))[0].email;

async function openSession(): Promise<string> {
  const [s] = await getDb()
    .insert(schema.session)
    .values({userId: me.id, token: crypto.randomUUID(), expiresAt: new Date(Date.now() + 3_600_000)})
    .returning({id: schema.session.id});
  return s.id;
}

beforeAll(async () => {
  admin = await actorFor('SYSTEM_ADMIN');
  const {id} = await createUser(admin, {name: 'Email Test', email: OLD, role: 'AUDITOR_READ_ONLY', tempPassword: PASSWORD});
  me = await actorFor('AUDITOR_READ_ONLY', OLD);
  expect(me.id).toBe(id);
  here = await openSession();
  await openSession();
  await getDb().insert(schema.verification).values({identifier: `reset-password:${TAG}`, value: id, expiresAt: new Date(Date.now() + 3_600_000)});
  return () => setUserActive(admin, id, false, 'Test finished');
});

describe('changing my own sign-in email', () => {
  it('needs the current password', async () => {
    await expect(changeMyEmail(me, {email: NEW, password: 'Wrong-Horse-9', sessionId: here})).rejects.toThrow('The current password is incorrect.');
    expect(await emailNow()).toBe(OLD);
  });

  it('refuses the email of another account, however it is typed', async () => {
    await expect(changeMyEmail(me, {email: ` ${admin.email.toUpperCase()} `, password: PASSWORD, sessionId: here})).rejects.toThrow('already exists');
    expect(await emailNow()).toBe(OLD);
  });

  it('refuses the email already in use on this account', async () => {
    await expect(changeMyEmail(me, {email: OLD, password: PASSWORD, sessionId: here})).rejects.toThrow('already your sign-in email');
  });

  it('changes the email, keeps this device and closes every other way in', async () => {
    await changeMyEmail(me, {email: NEW.toUpperCase(), password: PASSWORD, sessionId: here});

    expect(await emailNow()).toBe(NEW);
    const sessions = await getDb().select({id: schema.session.id}).from(schema.session).where(eq(schema.session.userId, me.id));
    expect(sessions).toEqual([{id: here}]);
    const links = await getDb().select().from(schema.verification).where(and(eq(schema.verification.value, me.id), like(schema.verification.identifier, 'reset-password:%')));
    expect(links).toEqual([]);
    const [entry] = await getDb().select().from(schema.auditEvent).where(and(eq(schema.auditEvent.targetId, me.id), eq(schema.auditEvent.action, 'user.change_email')));
    expect(entry).toMatchObject({beforeData: {email: OLD}, afterData: {email: NEW}});
    expect(sendEmail).toHaveBeenCalledWith(expect.objectContaining({to: OLD}));
  });
});
