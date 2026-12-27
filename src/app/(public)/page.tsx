import type {Metadata} from 'next';
import {HomeLanding} from '@/components/public/home/home-landing';
import {JsonLd} from '@/components/seo/json-ld';
import {getLocale, getT} from '@/lib/i18n/server';
import {organizationJsonLd, websiteJsonLd} from '@/lib/seo';
import {staticPublicPageMetadata} from '@/lib/seo-server';
import {
  getHomeSuccessStoriesEnabled,
  getPublicGallery,
  getPublicNews,
  getPublicSuccessStories,
} from '@/server/services/portal-content';
import {getPublicProjectRows, getPublicStats, getVerifiedPartnerOrgs} from '@/server/services/public';

export const dynamic = 'force-dynamic';

export function generateMetadata(): Metadata {
  return staticPublicPageMetadata('home', '/', {isAbsoluteTitle: true});
}

export default async function HomePage() {
  const [stats, rows, partners, allGallery, newsItems, homeStories, showStories] = await Promise.all([
    getPublicStats(),
    getPublicProjectRows(),
    getVerifiedPartnerOrgs(),
    getPublicGallery(),
    getPublicNews(),
    getPublicSuccessStories({homeOnly: true}),
    getHomeSuccessStoriesEnabled(),
  ]);

  const [locale, t] = await Promise.all([getLocale(), getT()]);

  const dbHeroSlides = allGallery.filter((g) => g.showInHero);

  return (
    <>
      <JsonLd data={[organizationJsonLd(t.seo.definition), websiteJsonLd(t.seo.home.description)]} />
      <HomeLanding
        rows={rows}
        stats={stats}
        partners={partners}
        heroSlides={dbHeroSlides}
        galleryItems={allGallery}
        newsItems={newsItems}
        successStories={showStories ? homeStories : []}
        t={t}
        locale={locale}
      />
    </>
  );
}
