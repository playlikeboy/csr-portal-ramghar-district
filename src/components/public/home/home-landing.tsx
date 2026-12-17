import type {Locale} from '@/lib/i18n/config';
import type {Dict} from '@/lib/i18n/dictionaries';
import type {PublicNewsRow} from '@/components/public/news-board';
import type {PublicGalleryRecord, PublicSuccessStoryRecord} from '@/server/services/portal-content';
import type {PublicProjectRow, getPublicStats} from '@/server/services/public';
import {CsrPortalDashboard} from './csr-portal-dashboard';
import {GalleryNewsSection} from './gallery-news-section';
import {HeroSlider} from './hero-slider';
import {PartnerLogosMarquee} from './partner-logos-marquee';
import type {VerifiedPartnerOrg} from './partner-logos-marquee';
import {SuccessStoriesSection} from './success-stories-section';
import {TokrieShowcase} from './tokrie-showcase';

type HomeStats = Awaited<ReturnType<typeof getPublicStats>>;

/**
 * Landing page modeled directly on csr.gov.in for Ramgarh district and its six blocks:
 * 1) Full-bleed Hero Image Slider
 * 2) FY-wise Tabs + 5-Column Green KPIs + District Block Map + Sector Buttons + Top Charts
 * 3) Editable Success Stories Highlight Section (toggled by IT Admin)
 * 4) News & Updates Bulletin + Interactive Photo Gallery Showcase
 * 5) Marquee of CSR Partner Logos
 * 6) Immutable Tokrie Ramgarh Local Products Banner & Showcase (locked against admin edits)
 */
export function HomeLanding({
  rows,
  stats,
  partners,
  heroSlides,
  galleryItems,
  newsItems,
  successStories,
  t,
  locale,
}: {
  rows: PublicProjectRow[];
  stats: HomeStats;
  partners: VerifiedPartnerOrg[];
  heroSlides: PublicGalleryRecord[];
  galleryItems: PublicGalleryRecord[];
  newsItems: PublicNewsRow[];
  successStories: PublicSuccessStoryRecord[];
  t: Dict;
  locale: Locale;
}) {
  return (
    <div className="flex flex-col">
      <HeroSlider slides={heroSlides} locale={locale} />
      <CsrPortalDashboard rows={rows} stats={stats} partners={partners} t={t} locale={locale} />
      {successStories.length > 0 ? <SuccessStoriesSection stories={successStories} locale={locale} /> : null}
      <GalleryNewsSection galleryItems={galleryItems} newsItems={newsItems} locale={locale} />
      <PartnerLogosMarquee partners={partners} t={t} locale={locale} />
      <TokrieShowcase locale={locale} />
    </div>
  );
}
