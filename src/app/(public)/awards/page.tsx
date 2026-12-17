import {Suspense} from 'react';
import type {Metadata} from 'next';
import {Band} from '@/components/public/blocks';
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
      <PageHeader
        title="District CSR Awards"
        description="Honouring exemplary CSR partners, implementing agencies, and high-impact initiatives in Ramgarh."
        breadcrumbs={[{label: t.common.home, href: '/'}, {label: 'District CSR Awards'}]}
      />
      <Suspense fallback={<Skeleton className="h-72 w-full rounded-none" />}>
        <AwardsBoard awards={awards} />
      </Suspense>
    </Band>
  );
}
