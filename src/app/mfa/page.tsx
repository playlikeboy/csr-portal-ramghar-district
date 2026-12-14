import type {Metadata} from 'next';
import Link from 'next/link';
import {redirect} from 'next/navigation';
import {BrandMark} from '@/components/shell/brand-mark';
import {requirePageActor} from '@/server/authz';
import {homeForRole, ROLE_LABELS} from '@/server/rbac';
import {MfaClient} from './mfa-client';

export const metadata: Metadata = {title: 'Authority Multi-Factor Authentication'};

export default async function MfaPage({searchParams}: {searchParams: Promise<{next?: string; setup?: string}>}) {
  const sp = await searchParams;
  const actor = await requirePageActor({next: '/mfa', skipMfaCheck: true});
  const nextPath = sp.next && sp.next.startsWith('/') && !sp.next.startsWith('//') ? sp.next : homeForRole(actor.role);

  if (actor.mfaEnabled && actor.mfaCompleted) {
    redirect(nextPath);
  }

  const mode: 'verify' | 'setup' = actor.mfaEnabled ? 'verify' : 'setup';

  return (
    <div className="flex min-h-dvh w-full flex-col items-center justify-center gap-6 bg-background-full px-4 py-10">
      <Link href="/" className="flex items-center gap-2.5">
        <BrandMark size={36} />
        <span className="text-headline-medium text-text-primary">Ramgarh CSR Connect</span>
      </Link>
      <MfaClient
        mode={mode}
        email={actor.email}
        roleLabel={ROLE_LABELS[actor.role].label}
        nextPath={nextPath}
      />
    </div>
  );
}
