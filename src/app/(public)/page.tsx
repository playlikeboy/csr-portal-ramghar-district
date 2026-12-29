import type {Metadata} from 'next';
import {HomeLanding} from '@/components/public/home/home-landing';
import {LiveRefresh} from '@/components/shell/live-refresh';
import {JsonLd} from '@/components/seo/json-ld';
import {getLocale, getT} from '@/lib/i18n/server';
import {faqJsonLd, organizationJsonLd, websiteJsonLd} from '@/lib/seo';
import {staticPublicPageMetadata} from '@/lib/seo-server';
import {
  getHomeSuccessStoriesEnabled,
  getPublicGallery,
  getPublicNews,
  getPublicSuccessStories,
} from '@/server/services/portal-content';
import {getLiveStamp} from '@/server/live-stamp';
import {getPublicPartnerPortals, getPublicTokrieShowcase} from '@/server/services/home-showcase';
import {getPublicProjectRows, getPublicStats, getVerifiedPartnerOrgs} from '@/server/services/public';

export const dynamic = 'force-dynamic';

export function generateMetadata(): Metadata {
  return staticPublicPageMetadata('home', '/', {isAbsoluteTitle: true});
}

export default async function HomePage() {
  const [stamp, stats, rows, partners, partnerPortals, tokrie, allGallery, newsItems, homeStories, showStories] = await Promise.all([
    getLiveStamp(),
    getPublicStats(),
    getPublicProjectRows(),
    getVerifiedPartnerOrgs(),
    getPublicPartnerPortals(),
    getPublicTokrieShowcase(),
    getPublicGallery(),
    getPublicNews(),
    getPublicSuccessStories({homeOnly: true}),
    getHomeSuccessStoriesEnabled(),
  ]);

  const [locale, t] = await Promise.all([getLocale(), getT()]);

  const dbHeroSlides = allGallery.filter((g) => g.showInHero);

  return (
    <>
      <JsonLd data={[organizationJsonLd(t.seo.definition), websiteJsonLd(t.seo.home.description), faqJsonLd(t.seo.qa)]} />
      <HomeLanding
        rows={rows}
        stats={stats}
        partners={partners}
        partnerPortals={partnerPortals}
        tokrie={tokrie}
        heroSlides={dbHeroSlides}
        galleryItems={allGallery}
        newsItems={newsItems}
        successStories={showStories ? homeStories : []}
        t={t}
        locale={locale}
      />
      <LiveRefresh stamp={stamp} everySeconds={60} />
    </>
  );
}
