import type {Metadata} from 'next';
import {HomeLanding} from '@/components/public/home/home-landing';
import {GALLERY_SLIDES} from '@/components/public/home/gallery-slides';
import {JsonLd} from '@/components/seo/json-ld';
import {DEFAULT_LOCALE} from '@/lib/i18n/config';
import {getStaticT} from '@/lib/i18n/server';
import {organizationJsonLd, websiteJsonLd} from '@/lib/seo';
import {staticPublicPageMetadata} from '@/lib/seo-server';
import {getPublicGallery, type PublicGalleryRecord} from '@/server/services/portal-content';
import {getPublicProjectRows, getPublicStats, getVerifiedPartnerOrgs} from '@/server/services/public';

export const dynamic = 'force-dynamic';

export function generateMetadata(): Metadata {
  return staticPublicPageMetadata('home', '/', {isAbsoluteTitle: true});
}

export default async function HomePage() {
  const [stats, rows, partners, dbSlides] = await Promise.all([
    getPublicStats(),
    getPublicProjectRows(),
    getVerifiedPartnerOrgs(),
    getPublicGallery({heroOnly: true}),
  ]);

  const locale = DEFAULT_LOCALE;
  const t = getStaticT(locale);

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
