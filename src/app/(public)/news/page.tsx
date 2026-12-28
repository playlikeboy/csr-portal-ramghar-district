import {Suspense} from 'react';
import type {Metadata} from 'next';
import {RiRssLine} from '@remixicon/react';
import {Band} from '@/components/public/blocks';
import {NothingYet} from '@/components/public/nothing-yet';
import {Illustration, PageDecor} from '@/components/illustrations';
import {NewsBoard} from '@/components/public/news-board';
import {JsonLd} from '@/components/seo/json-ld';
import {PageHeader} from '@/components/ui/common';
import {Skeleton} from '@/components/base/skeleton/skeleton';
import {getLocale, getT} from '@/lib/i18n/server';
import {breadcrumbJsonLd, collectionPageJsonLd} from '@/lib/seo';
import {publicPageMetadata} from '@/lib/seo-server';
import {getPublicNews} from '@/server/services/portal-content';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const base = await publicPageMetadata('news', '/news');
  return {...base, alternates: {...base.alternates, types: {'application/rss+xml': '/news/feed.xml'}}};
}

export default async function NewsPage() {
  const [items, t, locale] = await Promise.all([getPublicNews(), getT(), getLocale()]);
  const seo = t.seo.news;
  const title = locale === 'hi' ? 'समाचार एवं अपडेट' : 'News & Updates';

  return (
    <Band>
      <JsonLd
        data={[
          breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: title}]),
          collectionPageJsonLd({
            path: '/news',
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
      {items.length > 0 ? (
        <>
          <Suspense fallback={<Skeleton className="h-72 w-full rounded-none" />}>
            <NewsBoard items={items} />
          </Suspense>
          <a
            href={locale === 'hi' ? '/news/feed.xml?lang=hi' : '/news/feed.xml'}
            className="inline-flex items-center gap-1.5 self-start text-body-2-medium text-portal-active outline-none hover:underline focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <RiRssLine className="size-4" aria-hidden />
            {locale === 'hi' ? 'RSS से अपडेट पाएँ' : 'Follow updates by RSS'}
          </a>
        </>
      ) : (
        <NothingYet kind="news" t={t} />
      )}
    </Band>
  );
}
