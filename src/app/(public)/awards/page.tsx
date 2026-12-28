import {Suspense} from 'react';
import type {Metadata} from 'next';
import {Band} from '@/components/public/blocks';
import {NothingYet} from '@/components/public/nothing-yet';
import {Illustration, PageDecor} from '@/components/illustrations';
import {AwardsBoard} from '@/components/public/awards-board';
import {JsonLd} from '@/components/seo/json-ld';
import {PageHeader} from '@/components/ui/common';
import {Skeleton} from '@/components/base/skeleton/skeleton';
import {getLocale, getT} from '@/lib/i18n/server';
import {breadcrumbJsonLd, collectionPageJsonLd} from '@/lib/seo';
import {publicPageMetadata} from '@/lib/seo-server';
import {getPublicAwards} from '@/server/services/portal-content';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('awards', '/awards');
}

export default async function AwardsPage() {
  const [awards, t, locale] = await Promise.all([getPublicAwards(), getT(), getLocale()]);
  const seo = t.seo.awards;
  const title = locale === 'hi' ? 'ज़िला CSR पुरस्कार' : 'District CSR Awards';

  return (
    <Band>
      <JsonLd
        data={[
          breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: title}]),
          collectionPageJsonLd({
            path: '/awards',
            name: seo.title,
            description: seo.description,
            inLanguage: locale === 'hi' ? 'hi-IN' : 'en-IN',
          }),
        ]}
      />
      <div className="relative overflow-hidden">
        <PageDecor corners={false} className="opacity-80" />
        <div className="relative flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <PageHeader
            title={title}
            description={seo.description}
            breadcrumbs={[{label: t.common.home, href: '/'}, {label: title}]}
            className="min-w-0 flex-1"
          />
          <span className="flex items-center gap-2" aria-hidden="true">
            <Illustration src="/illustrations/badges/verified.svg" alt="" aria-hidden width={56} height={40} className="h-12 w-auto object-contain" />
            <Illustration src="/illustrations/badges/value.svg" alt="" aria-hidden width={56} height={40} className="h-12 w-auto object-contain" />
          </span>
        </div>
      </div>
      {awards.length > 0 ? (
        <Suspense fallback={<Skeleton className="h-72 w-full rounded-none" />}>
          <AwardsBoard awards={awards} />
        </Suspense>
      ) : (
        <NothingYet kind="awards" t={t} />
      )}
    </Band>
  );
}
