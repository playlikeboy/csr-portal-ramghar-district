import {Suspense} from 'react';
import type {Metadata} from 'next';
import Link from 'next/link';
import {eq} from 'drizzle-orm';
import {Band} from '@/components/public/blocks';
import {Illustration, PageDecor} from '@/components/illustrations';
import {PageHeader, PortalPanel} from '@/components/ui/common';
import {ContactForm} from '@/components/public/contact-form';
import {Skeleton, SkeletonText} from '@/components/base/skeleton/skeleton';
import {getStaticT} from '@/lib/i18n/server';
import {getDb, schema} from '@/server/db';
import {staticPublicPageMetadata} from '@/lib/seo-server';
import {JsonLd} from '@/components/seo/json-ld';
import {breadcrumbJsonLd} from '@/lib/seo';

export const dynamic = 'force-dynamic';

export function generateMetadata(): Metadata {
  return staticPublicPageMetadata('contact', '/contact');
}

export default async function ContactPage() {
  const t = getStaticT();
  const supportNote = await getDb()
    .select({value: schema.systemSetting.value})
    .from(schema.systemSetting)
    .where(eq(schema.systemSetting.key, 'support_contact_note'))
    .then((r) => (typeof r[0]?.value === 'string' ? r[0].value.trim() : ''))
    .catch(() => '');

  const c = t.pages.contact;
  return (
    <Band>
      <JsonLd data={breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: c.crumb}])} />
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
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <PortalPanel title={c.title} className="lg:col-span-7" padding="lg">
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
        <div className="flex flex-col gap-4 lg:col-span-5">
          <PortalPanel title={c.beforeTitle}>
            <div className="flex flex-col gap-2">
              <p className="text-body-regular text-text-secondary">
                {c.registerBefore}
                <Link href="/projects" className="font-medium text-portal-active hover:underline">
                  {t.header.nav.projects}
                </Link>
                {c.registerAfter}
              </p>
              <p className="text-body-regular text-text-secondary">{c.correction}</p>
            </div>
          </PortalPanel>
          <PortalPanel tinted title={c.officialTitle}>
            <div className="flex flex-col gap-2">
              <p className="text-body-regular text-text-secondary">
                {c.officialBefore}
                <a href="https://ramgarh.nic.in" target="_blank" rel="noopener noreferrer" className="font-medium text-portal-active hover:underline">
                  {c.officialLink}
                </a>
                {c.officialAfter}
              </p>
              {supportNote ? <p className="text-body-regular text-text-secondary">{supportNote}</p> : null}
              <p className="text-caption-1-regular text-text-tertiary">{c.notGrievance}</p>
            </div>
          </PortalPanel>
        </div>
      </div>
    </Band>
  );
}
