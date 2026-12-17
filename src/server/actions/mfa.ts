'use server';

import {revalidatePath} from 'next/cache';
import {headers} from 'next/headers';
import {z} from 'zod';
import {runAction} from '../action';
import {getAuth} from '../auth';
import {requireActor} from '../authz';
import {beginMfaEnrollment, confirmMfaEnrollment, disableMfaForUser, skipMfaSession, verifyMfaSession} from '../services/mfa';

const EmptyInput = z.object({});
const CodeInput = z.object({code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit authenticator code.')});
const OptionalCodeInput = z.object({code: z.string().trim().optional()});

async function currentSessionToken(): Promise<string | null> {
  const s = await getAuth().api.getSession({headers: await headers()});
  return s?.session?.token ?? null;
}

export async function beginMfaEnrollmentAction() {
  return runAction(EmptyInput, {}, async () => {
    const actor = await requireActor();
    const res = await beginMfaEnrollment(actor);
    revalidatePath('/account');
    revalidatePath('/mfa');
    return res;
  }, 'Authenticator key generated.');
}

export async function confirmMfaEnrollmentAction(input: z.input<typeof CodeInput>) {
  return runAction(CodeInput, input, async (d) => {
    const actor = await requireActor();
    const token = await currentSessionToken();
    await confirmMfaEnrollment(actor, token, d.code);
    revalidatePath('/account');
    revalidatePath('/mfa');
    revalidatePath('/dc');
    revalidatePath('/admin/dashboard');
  }, 'Multi-factor authentication is now active.');
}

export async function verifyMfaChallengeAction(input: z.input<typeof CodeInput>) {
  return runAction(CodeInput, input, async (d) => {
    const actor = await requireActor();
    const token = await currentSessionToken();
    await verifyMfaSession(actor, token, d.code);
    revalidatePath('/mfa');
    revalidatePath('/dc');
    revalidatePath('/admin/dashboard');
  }, 'MFA verified for this session.');
}

export async function skipMfaChallengeAction() {
  return runAction(EmptyInput, {}, async () => {
    const actor = await requireActor();
    const token = await currentSessionToken();
    await skipMfaSession(actor, token);
    revalidatePath('/mfa');
    revalidatePath('/dc');
    revalidatePath('/admin/dashboard');
  }, 'Skipped optional MFA for this session.');
}

export async function disableMfaAction(input: z.input<typeof OptionalCodeInput> = {}) {
  return runAction(OptionalCodeInput, input, async (d) => {
    const actor = await requireActor();
    await disableMfaForUser(actor, d.code);
    revalidatePath('/account');
    revalidatePath('/mfa');
  }, 'Multi-factor authentication disabled.');
}
