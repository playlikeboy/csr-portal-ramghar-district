import type {Metadata} from 'next';
import Link from 'next/link';
import {eq} from 'drizzle-orm';
import {Band} from '@/components/public/blocks';
import {PageHeader, SurfaceCard} from '@/components/ui/common';
import {ContactForm} from '@/components/public/contact-form';
import {getT} from '@/lib/i18n/server';
import {getDb, schema} from '@/server/db';
import {publicPageMetadata} from '@/lib/seo-server';
import {JsonLd} from '@/components/seo/json-ld';
import {breadcrumbJsonLd} from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('contact', '/contact');
}

export default async function ContactPage({searchParams}: {searchParams: Promise<{topic?: string}>}) {
  const [{topic}, t, supportNote] = await Promise.all([
    searchParams,
    getT(),
    getDb()
      .select({value: schema.systemSetting.value})
      .from(schema.systemSetting)
      .where(eq(schema.systemSetting.key, 'support_contact_note'))
      .then((r) => (typeof r[0]?.value === 'string' ? r[0].value.trim() : ''))
      .catch(() => ''),
  ]);
  const c = t.pages.contact;
  return (
    <Band>
      <JsonLd data={breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: c.crumb}])} />
      <PageHeader title={c.title} description={c.description} breadcrumbs={[{label: t.common.home, href: '/'}, {label: c.crumb}]} />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <SurfaceCard padding="lg" className="lg:col-span-7">
          <ContactForm defaultSubject={topic} />
        </SurfaceCard>
        <div className="flex flex-col gap-4 lg:col-span-5">
          <SurfaceCard>
            <div className="flex flex-col gap-2">
              <h2 className="text-title-3-semibold text-text-primary">{c.beforeTitle}</h2>
              <p className="text-body-regular text-text-secondary">
                {c.registerBefore}
                <Link href="/register" className="font-medium text-accent-600 hover:underline">
                  {c.registerLink}
                </Link>
                {c.registerAfter}
              </p>
              <p className="text-body-regular text-text-secondary">{c.correction}</p>
            </div>
          </SurfaceCard>
          <SurfaceCard tone="muted">
            <div className="flex flex-col gap-2">
              <h2 className="text-title-3-semibold text-text-primary">{c.officialTitle}</h2>
              <p className="text-body-regular text-text-secondary">
                {c.officialBefore}
                <a href="https://ramgarh.nic.in" target="_blank" rel="noopener noreferrer" className="font-medium text-accent-600 hover:underline">
                  {c.officialLink}
                </a>
                {c.officialAfter}
              </p>
              {supportNote ? <p className="text-body-regular text-text-secondary">{supportNote}</p> : null}
              <p className="text-caption-1-regular text-text-tertiary">{c.notGrievance}</p>
            </div>
          </SurfaceCard>
        </div>
      </div>
    </Band>
  );
}
