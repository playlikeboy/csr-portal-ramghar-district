import type {Metadata} from 'next';
import {HomeLanding} from '@/components/public/home/home-landing';
import {GALLERY_SLIDES} from '@/components/public/home/gallery-slides';
import {JsonLd} from '@/components/seo/json-ld';
import {getLocale, getT} from '@/lib/i18n/server';
import {organizationJsonLd, websiteJsonLd} from '@/lib/seo';
import {publicPageMetadata} from '@/lib/seo-server';
import {getPublicGallery, type PublicGalleryRecord} from '@/server/services/portal-content';
import {getPublicProjectRows, getPublicStats, getVerifiedPartnerOrgs} from '@/server/services/public';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('home', '/', {isAbsoluteTitle: true});
}

export default async function HomePage() {
  const [stats, rows, partners, dbSlides, t, locale] = await Promise.all([
    getPublicStats(),
    getPublicProjectRows(),
    getVerifiedPartnerOrgs(),
    getPublicGallery({heroOnly: true}),
    getT(),
    getLocale(),
  ]);

  const fallbackSlides: PublicGalleryRecord[] = GALLERY_SLIDES.map((s, idx) => ({
    id: `fallback-${idx}`,
    src: s.src,
    title: s.place,
    titleHi: null,
    caption: s.message,
    captionHi: null,
    category: 'HERO',
    blockName: null,
    sourceCredit: `${s.author} · ${s.license}`,
    ctaHref: s.cta.href,
    showInHero: true,
    sortOrder: idx,
    isDemo: true,
  }));

  return (
    <>
      <JsonLd data={[organizationJsonLd(t.seo.definition), websiteJsonLd(t.seo.home.description)]} />
      <HomeLanding
        rows={rows}
        stats={stats}
        partners={partners}
        heroSlides={dbSlides.length > 0 ? dbSlides : fallbackSlides}
        t={t}
        locale={locale}
      />
    </>
  );
}
