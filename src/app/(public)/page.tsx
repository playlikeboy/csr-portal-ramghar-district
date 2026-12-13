import type {Metadata} from 'next';
import {getPublicProjectRows, getPublicStats} from '@/server/services/public';
import {getLocale, getT} from '@/lib/i18n/server';
import {publicPageMetadata} from '@/lib/seo-server';
import {organizationJsonLd, websiteJsonLd} from '@/lib/seo';
import {JsonLd} from '@/components/seo/json-ld';
import {HomeLanding} from '@/components/public/home/home-landing';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('home', '/', {isAbsoluteTitle: true});
}

export default async function HomePage() {
  const [stats, rows, t, locale] = await Promise.all([getPublicStats(), getPublicProjectRows(), getT(), getLocale()]);

  return (
    <>
      <JsonLd data={[organizationJsonLd(t.seo.definition), websiteJsonLd(t.seo.home.description)]} />
      <HomeLanding rows={rows} stats={stats} t={t} locale={locale} />
    </>
  );
}
