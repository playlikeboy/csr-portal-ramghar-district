import type {ReactNode} from 'react';
import {PublicShell} from '@/components/public/public-shell';
import {PublicFooter} from '@/components/public/public-footer';
import {GuideHost} from '@/components/guide/guide-host';

export default function PublicLayout({children}: {children: ReactNode}) {
  return (
    <PublicShell footer={<PublicFooter />}>
      <div className="relative">{children}</div>
      <GuideHost role="PUBLIC" autoOpen={false} />
    </PublicShell>
  );
}
