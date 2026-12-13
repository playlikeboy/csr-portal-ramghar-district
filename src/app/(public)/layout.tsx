import type {ReactNode} from 'react';
import '@/styles/home-landing.css';
import {PublicShell} from '@/components/public/public-shell';
import {PublicFooter} from '@/components/public/public-footer';
import {GuideHost} from '@/components/guide/guide-host';
import {getActor} from '@/server/authz';
import {homeForRole} from '@/server/rbac';
import {getT} from '@/lib/i18n/server';

export default async function PublicLayout({children}: {children: ReactNode}) {
  const [actor, t] = await Promise.all([getActor(), getT()]);
  return (
    <PublicShell signedInHref={actor ? homeForRole(actor.role) : null} footer={<PublicFooter t={t} />}>
      {children}
      <GuideHost role="PUBLIC" autoOpen={false} />
    </PublicShell>
  );
}
