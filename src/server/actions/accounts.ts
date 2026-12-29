'use server';

import {revalidatePath} from 'next/cache';
import {z} from 'zod';
import {requireActor} from '../authz';
import {runAction, zOptText, zRequired} from '../action';
import {ROLES} from '../db/schema';
import {changeUserRole, createUser, deleteUser, generateTempPassword, resetUserMfa, resetUserPassword, setUserActive, updateUserProfile} from '../services/accounts';

const zOptUuid = z
  .union([z.literal(''), z.null(), z.undefined(), z.string().uuid()])
  .transform((v) => (v ? v : null));

const CreateUser = z.object({
  name: zRequired('Name', 120),
  email: z.string().trim().email('Enter a valid email address').max(200),
  role: z.enum(ROLES).refine((r) => r !== 'PUBLIC', 'Choose a role'),
  designation: zOptText(120),
  phone: zOptText(30),
  departmentId: zOptUuid,
  organizationId: zOptUuid,
  tempPassword: z.string().min(10, 'At least 10 characters').max(128),
});

export async function createUserAction(input: unknown) {
  return runAction(
    CreateUser,
    input,
    async (d) => {
      const actor = await requireActor('user.manage');
      const res = await createUser(actor, d);
      revalidatePath('/admin/users');
      return res;
    },
    'User created. Share the temporary password through an official channel.',
  );
}

export async function setUserActiveAction(input: unknown) {
  return runAction(z.object({userId: z.string().min(1), isActive: z.boolean(), reason: z.string().trim().max(500).default('')}), input, async (d) => {
    const actor = await requireActor('user.manage');
    await setUserActive(actor, d.userId, d.isActive, d.reason);
    revalidatePath('/admin/users');
    return null;
  });
}

export async function resetPasswordAction(input: unknown) {
  return runAction(z.object({userId: z.string().min(1), tempPassword: z.string().min(10).max(128)}), input, async (d) => {
    const actor = await requireActor('user.manage');
    await resetUserPassword(actor, d.userId, d.tempPassword);
    return null;
  }, 'Temporary password set. The user’s sessions were ended.');
}

export async function changeRoleAction(input: unknown) {
  return runAction(
    z.object({userId: z.string().min(1), role: z.enum(ROLES).refine((r) => r !== 'PUBLIC', 'Choose a role'), departmentId: zOptUuid, organizationId: zOptUuid, reason: zRequired('Reason', 500)}),
    input,
    async (d) => {
      const actor = await requireActor('user.manage');
      await changeUserRole(actor, d.userId, d);
      revalidatePath('/admin/users');
      return null;
    },
    'Role updated. The user must sign in again.',
  );
}

const ProfileInput = z.object({userId: z.string().min(1), name: zRequired('Name', 120), email: z.string().trim().email('Enter a valid email address').max(200), designation: zOptText(120), phone: zOptText(30)});
export async function updateUserProfileAction(input: z.input<typeof ProfileInput>) {
  return runAction(
    ProfileInput,
    input,
    async ({userId, ...profile}): Promise<undefined> => {
      const actor = await requireActor('user.manage');
      await updateUserProfile(actor, userId, profile);
      revalidatePath('/admin/users');
    },
    'Changes saved.',
  );
}

const DeleteInput = z.object({userId: z.string().min(1), reason: zRequired('Reason', 500)});
export async function deleteUserAction(input: z.input<typeof DeleteInput>) {
  return runAction(
    DeleteInput,
    input,
    async (d): Promise<undefined> => {
      const actor = await requireActor('user.manage');
      await deleteUser(actor, d.userId, d.reason);
      revalidatePath('/admin/users');
    },
    'Account deleted.',
  );
}

export async function resetUserMfaAction(input: unknown) {
  return runAction(z.object({userId: z.string().min(1), reason: z.string().trim().max(500).default('')}), input, async (d) => {
    const actor = await requireActor('user.manage');
    await resetUserMfa(actor, d.userId, d.reason);
    revalidatePath('/admin/users');
    return null;
  }, 'Authenticator MFA reset. User will scan a fresh QR code at next sign-in.');
}

/** Suggests a strong temporary password (generated server-side). */
export async function suggestPasswordAction() {
  await requireActor('user.manage');
  return generateTempPassword();
}
