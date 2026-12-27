import type {Locale} from '@/lib/i18n/config';
import type {Dict} from '@/lib/i18n/dictionaries';
import type {PublicNewsRow} from '@/components/public/news-board';
import type {PublicGalleryRecord, PublicSuccessStoryRecord} from '@/server/services/portal-content';
import type {PublicProjectRow, getPublicStats} from '@/server/services/public';
import type {PartnerPortalItem, TokrieShowcaseContent} from '@/lib/home-showcase';
import {DistrictSnapshotInfographic, type DistrictSnapshotStats} from '@/components/public/infographics';
import {Illustration, SectorBadge as IllustrationSectorBadge} from '@/components/illustrations';
import {CsrPortalDashboard} from './csr-portal-dashboard';
import {GalleryNewsSection} from './gallery-news-section';
import {HeroSlider} from './hero-slider';
import {PartnerLogosMarquee} from './partner-logos-marquee';
import type {VerifiedPartnerOrg} from './partner-logos-marquee';
import {SuccessStoriesSection} from './success-stories-section';
import {TokrieShowcase} from './tokrie-showcase';

const HOME_SECTOR_BADGES = [
  {sector: 'education', en: 'Education', hi: 'शिक्षा'},
  {sector: 'health', en: 'Health', hi: 'स्वास्थ्य'},
  {sector: 'water', en: 'Water', hi: 'जल'},
  {sector: 'environment', en: 'Environment', hi: 'पर्यावरण'},
  {sector: 'livelihood', en: 'Livelihood', hi: 'आजीविका'},
  {sector: 'partnership', en: 'Partnership', hi: 'साझेदारी'},
] as const;

function HomeVisualStrip({locale}: {locale: Locale}) {
  const isHi = locale === 'hi';
  return (
    <section
      className="relative w-full min-w-0 overflow-hidden border-y border-separator-border bg-background-primary-default px-4 py-8 sm:px-6"
      aria-label={isHi ? 'ज़िला विकास दृश्य' : 'District development scenes'}
    >
      <div className="mx-auto flex w-full min-w-0 max-w-[1240px] flex-col gap-6">
        <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-2">
          <Illustration
            src="/illustrations/scenes/home-fields.svg"
            alt=""
            aria-hidden
            className="mx-auto h-auto w-full max-h-48 object-contain"
          />
          <Illustration
            src="/illustrations/scenes/home-town.svg"
            alt=""
            aria-hidden
            className="mx-auto h-auto w-full max-h-48 object-contain"
          />
        </div>
        <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
          {HOME_SECTOR_BADGES.map((item) => (
            <li key={item.sector}>
              <IllustrationSectorBadge
                sector={item.sector}
                label={isHi ? item.hi : item.en}
                badgeClassName="h-10 w-14"
                width={56}
                height={36}
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

type HomeStats = Awaited<ReturnType<typeof getPublicStats>> & DistrictSnapshotStats;

/**
 * Landing page modeled directly on csr.gov.in for Ramgarh district and its six blocks:
 * 1) Full-bleed Hero Image Slider
 * 2) FY-wise Tabs + 5-Column Green KPIs + District Block Map + Sector Buttons + Top Charts
 * 3) Editable Success Stories Highlight Section (toggled by IT Admin)
 * 4) News & Updates Bulletin + Interactive Photo Gallery Showcase
 * 5) Marquee of CSR Partner Logos (editable by IT Admin)
 * 6) Ramgarh की Tokrie Local Products Banner & Showcase (editable by IT Admin)
 */
export function HomeLanding({
  rows,
  stats,
  partners,
  partnerPortals,
  tokrie,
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
  partnerPortals: PartnerPortalItem[];
  tokrie: TokrieShowcaseContent;
  heroSlides: PublicGalleryRecord[];
  galleryItems: PublicGalleryRecord[];
  newsItems: PublicNewsRow[];
  successStories: PublicSuccessStoryRecord[];
  t: Dict;
  locale: Locale;
}) {
  return (
    <div className="flex flex-col">
      <h1 className="sr-only">{locale === 'hi' ? 'रामगढ़ CSR कनेक्ट' : 'Ramgarh CSR Connect'}</h1>
      <HeroSlider slides={heroSlides} locale={locale} />
      <CsrPortalDashboard rows={rows} stats={stats} partners={partners} t={t} locale={locale} />
      <HomeVisualStrip locale={locale} />
      <DistrictSnapshotInfographic locale={locale} stats={stats} />
      {successStories.length > 0 ? <SuccessStoriesSection stories={successStories} locale={locale} /> : null}
      <GalleryNewsSection galleryItems={galleryItems} newsItems={newsItems} locale={locale} />
      <TokrieShowcase locale={locale} content={tokrie} />
      <PartnerLogosMarquee partners={partners} partnerPortals={partnerPortals} t={t} locale={locale} />
    </div>
  );
}
