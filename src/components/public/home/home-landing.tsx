import type {Locale} from '@/lib/i18n/config';
import type {Dict} from '@/lib/i18n/dictionaries';
import type {PublicGalleryRecord} from '@/server/services/portal-content';
import type {PublicProjectRow, getPublicStats} from '@/server/services/public';
import {CsrPortalDashboard} from './csr-portal-dashboard';
import {HeroSlider} from './hero-slider';
import {PartnerLogosMarquee} from './partner-logos-marquee';
import type {VerifiedPartnerOrg} from './partner-logos-marquee';
import {TokrieShowcase} from './tokrie-showcase';

type HomeStats = Awaited<ReturnType<typeof getPublicStats>>;

/**
 * Landing page modeled directly on csr.gov.in for Ramgarh district and its six blocks:
 * 1) Full-bleed Hero Image Slider
 * 2) FY-wise Tabs + 5-Column Green KPIs
 * 3) District Block Map + Sector Hexagons + Top Blocks & Top Partners Bar Charts
 * 4) Marquee of CSR Partner Logos
 * 5) Immutable Tokrie Ramgarh Local Products Banner & Showcase (locked against admin edits)
 */
export function HomeLanding({
  rows,
  stats,
  partners,
  heroSlides,
  t,
  locale,
}: {
  rows: PublicProjectRow[];
  stats: HomeStats;
  partners: VerifiedPartnerOrg[];
  heroSlides: PublicGalleryRecord[];
  t: Dict;
  locale: Locale;
}) {
  return (
    <div className="flex flex-col">
      <HeroSlider slides={heroSlides} locale={locale} />
      <CsrPortalDashboard rows={rows} stats={stats} partners={partners} t={t} locale={locale} />
      <PartnerLogosMarquee partners={partners} t={t} locale={locale} />
      <TokrieShowcase locale={locale} />
    </div>
  );
}
