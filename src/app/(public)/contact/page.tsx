import {Suspense} from 'react';
import type {Metadata} from 'next';
import Link from 'next/link';
import {RiArrowRightLine, RiMapPinAddLine} from '@remixicon/react';
import {Band} from '@/components/public/blocks';
import {Illustration, PageDecor} from '@/components/illustrations';
import {PageHeader, PortalPanel} from '@/components/ui/common';
import {ContactForm} from '@/components/public/contact-form';
import {Skeleton, SkeletonText} from '@/components/base/skeleton/skeleton';
import {getLocale, getT} from '@/lib/i18n/server';
import {publicPageMetadata} from '@/lib/seo-server';
import {JsonLd} from '@/components/seo/json-ld';
import {breadcrumbJsonLd, collectionPageJsonLd} from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('contact', '/contact');
}

export default async function ContactPage() {
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const c = t.pages.contact;
  return (
    <Band>
      <JsonLd
        data={[
          breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: c.crumb}]),
          collectionPageJsonLd({
            path: '/contact',
            name: t.seo.contact.title,
            description: t.seo.contact.description,
            inLanguage: locale === 'hi' ? 'hi-IN' : 'en-IN',
          }),
        ]}
      />
      <div className="relative overflow-hidden">
        <PageDecor corners={false} className="opacity-80" />
        <div className="relative flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <PageHeader
            title={c.title}
            description={c.description}
            breadcrumbs={[{label: t.common.home, href: '/'}, {label: c.crumb}]}
            className="min-w-0 flex-1"
          />
          <Illustration
            src="/illustrations/city/paper-plane.svg"
            alt=""
            aria-hidden
            width={72}
            height={72}
            className="mx-auto h-14 w-auto object-contain lg:h-16"
          />
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
        <Link
          href="/suggest"
          className="group flex items-center justify-between gap-4 border border-border-button-default bg-portal-surface-tint p-4 outline-none transition-colors hover:border-portal-active focus-visible:ring-2 focus-visible:ring-border-focus-ring"
        >
          <span className="flex min-w-0 items-center gap-3">
            <RiMapPinAddLine className="size-6 shrink-0 text-portal-kpi-accent" aria-hidden="true" />
            <span className="text-body-medium text-text-primary">{locale === 'hi' ? 'अपने गाँव की ज़रूरत बताएँ' : 'Suggest a need for your village'}</span>
          </span>
          <RiArrowRightLine className="size-5 shrink-0 text-text-secondary transition-transform group-hover:translate-x-1 motion-reduce:transition-none rtl:-scale-x-100" aria-hidden="true" />
        </Link>
        <PortalPanel title={c.formTitle} padding="lg">
          <Suspense
            fallback={
              <div className="flex flex-col gap-4">
                <Skeleton className="h-10 w-full rounded-none" />
                <Skeleton className="h-10 w-full rounded-none" />
                <SkeletonText lines={4} />
              </div>
            }
          >
            <ContactForm />
          </Suspense>
        </PortalPanel>
      </div>
    </Band>
  );
}
