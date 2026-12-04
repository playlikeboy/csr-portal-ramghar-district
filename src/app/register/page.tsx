import type {Metadata} from 'next';
import {redirect} from 'next/navigation';
import {getActor} from '@/server/authz';
import {homeForRole} from '@/server/rbac';
import {AuthFrame} from '@/components/public/auth-frame';
import {RegisterForm} from './register-form';

export const metadata: Metadata = {title: 'Register your organization'};

export default async function RegisterPage({searchParams}: {searchParams: Promise<{kind?: string}>}) {
  const actor = await getActor();
  if (actor) redirect(homeForRole(actor.role));
  const {kind} = await searchParams;
  return (
    <AuthFrame maxWidth={720}>
      <RegisterForm initialKind={kind === 'agency' ? 'IMPLEMENTING_AGENCY' : 'CORPORATE'} />
    </AuthFrame>
  );
}
