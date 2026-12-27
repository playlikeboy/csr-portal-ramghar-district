import {Suspense} from 'react';
import type {Metadata} from 'next';
import {Band} from '@/components/public/blocks';
import {Illustration, PageDecor} from '@/components/illustrations';
import {AwardsBoard} from '@/components/public/awards-board';
import {PageHeader} from '@/components/ui/common';
import {Skeleton} from '@/components/base/skeleton/skeleton';
import {DEFAULT_LOCALE} from '@/lib/i18n/config';
import {getStaticT} from '@/lib/i18n/server';
import {buildPageMetadata} from '@/lib/seo';
import {getPublicAwards} from '@/server/services/portal-content';

export const dynamic = 'force-dynamic';

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    path: '/awards',
    title: 'District CSR Awards',
    description: 'Recognition for exemplary CSR contributions and measurable community outcomes in Ramgarh.',
    locale: DEFAULT_LOCALE,
  });
}

export default async function AwardsPage() {
  const [awards, t] = await Promise.all([getPublicAwards(), Promise.resolve(getStaticT())]);

  return (
    <Band>
      <div className="relative overflow-hidden">
        <PageDecor corners={false} className="opacity-80" />
        <div className="relative flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <PageHeader
            title="District CSR Awards"
            description="Honouring exemplary CSR partners, implementing agencies, and high-impact initiatives in Ramgarh."
            breadcrumbs={[{label: t.common.home, href: '/'}, {label: 'District CSR Awards'}]}
            className="min-w-0 flex-1"
          />
          <span className="flex items-center gap-2" aria-hidden="true">
            <Illustration src="/illustrations/badges/verified.svg" alt="" aria-hidden width={56} height={40} className="h-12 w-auto object-contain" />
            <Illustration src="/illustrations/badges/value.svg" alt="" aria-hidden width={56} height={40} className="h-12 w-auto object-contain" />
          </span>
        </div>
      </div>
      <Suspense fallback={<Skeleton className="h-72 w-full rounded-none" />}>
        <AwardsBoard awards={awards} />
      </Suspense>
    </Band>
  );
}
