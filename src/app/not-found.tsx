import type {Metadata} from 'next';
import {NotFoundPanel} from '@/components/public/not-found-panel';
import {PublicFooter} from '@/components/public/public-footer';
import {PublicShell} from '@/components/public/public-shell';

export const metadata: Metadata = {title: 'Page not found'};

/** Unknown addresses, and public records that were removed or never published. */
export default function NotFound() {
  return (
    <PublicShell footer={<PublicFooter />}>
      <NotFoundPanel />
    </PublicShell>
  );
}
