import type {Metadata} from 'next';
import {ButtonLink} from '@/components/base/buttons/button';
import {EmptyIllustration} from '@/components/illustrations';
import {EmptyStateCard} from '@/components/ui/common';
import {getT} from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return {title: (await getT()).auth.denied.metaTitle};
}

export default async function AccessDenied() {
  const d = (await getT()).auth.denied;
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background-full p-6">
      <div className="flex w-full max-w-lg flex-col items-center gap-3">
        <EmptyIllustration scene="cityscape" className="max-w-xs" />
        <EmptyStateCard
          title={d.title}
          description={d.text}
          className="w-full"
          illustration={false}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <ButtonLink href="/workspace" variant="primary" size="small">
                {d.workspace}
              </ButtonLink>
              <ButtonLink href="/" variant="secondary" size="small">
                {d.publicPortal}
              </ButtonLink>
            </div>
          }
        />
      </div>
    </div>
  );
}
