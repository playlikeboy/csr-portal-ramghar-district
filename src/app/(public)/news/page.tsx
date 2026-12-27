import {Suspense} from 'react';
import type {Metadata} from 'next';
import {Band} from '@/components/public/blocks';
import {Illustration, PageDecor} from '@/components/illustrations';
import {NewsBoard} from '@/components/public/news-board';
import {PageHeader} from '@/components/ui/common';
import {Skeleton} from '@/components/base/skeleton/skeleton';
import {DEFAULT_LOCALE} from '@/lib/i18n/config';
import {getStaticT} from '@/lib/i18n/server';
import {buildPageMetadata} from '@/lib/seo';
import {getPublicNews} from '@/server/services/portal-content';

export const dynamic = 'force-dynamic';

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    path: '/news',
    title: 'News & Updates',
    description: 'Circulars, public notices, events, and portal updates from the Ramgarh District CSR Cell.',
    locale: DEFAULT_LOCALE,
  });
}

export default async function NewsPage() {
  const [items, t] = await Promise.all([getPublicNews(), Promise.resolve(getStaticT())]);

  return (
    <Band>
      <div className="relative overflow-hidden">
        <PageDecor corners={false} className="opacity-80" />
        <div className="relative flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <PageHeader
            title="News & Updates"
            description="District CSR Cell circulars, public notices, consultation events, and portal announcements."
            breadcrumbs={[{label: t.common.home, href: '/'}, {label: 'News & Updates'}]}
            className="min-w-0 flex-1"
          />
          <Illustration
            src="/illustrations/city/paper-plane.svg"
            alt=""
            aria-hidden
            width={64}
            height={64}
            className="mx-auto h-14 w-auto object-contain"
          />
        </div>
      </div>
      <Suspense fallback={<Skeleton className="h-72 w-full rounded-none" />}>
        <NewsBoard items={items} />
      </Suspense>
    </Band>
  );
}
