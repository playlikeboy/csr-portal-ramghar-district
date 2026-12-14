import type {Metadata} from 'next';
import {getPublicProjectRows, getPublicStats, getVerifiedPartnerOrgs} from '@/server/services/public';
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
  const [stats, rows, partners, t, locale] = await Promise.all([
    getPublicStats(),
    getPublicProjectRows(),
    getVerifiedPartnerOrgs(),
    getT(),
    getLocale(),
  ]);

  const partnerProjectCounts: Record<string, number> = {};
  for (const r of rows) {
    for (const orgId of r.partnerOrgIds) {
      partnerProjectCounts[orgId] = (partnerProjectCounts[orgId] ?? 0) + 1;
    }
  }

  return (
    <>
      <JsonLd data={[organizationJsonLd(t.seo.definition), websiteJsonLd(t.seo.home.description)]} />
      <HomeLanding
        rows={rows}
        stats={stats}
        partners={partners}
        partnerProjectCounts={partnerProjectCounts}
        t={t}
        locale={locale}
      />
    </>
  );
}
