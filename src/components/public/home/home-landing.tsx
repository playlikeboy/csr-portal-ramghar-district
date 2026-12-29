import Link from 'next/link';
import type {Locale} from '@/lib/i18n/config';
import type {Dict} from '@/lib/i18n/dictionaries';
import type {PublicNewsRow} from '@/components/public/news-board';
import type {PublicGalleryRecord, PublicSuccessStoryRecord} from '@/server/services/portal-content';
import type {PublicProjectRow, getPublicStats} from '@/server/services/public';
import type {PartnerPortalItem, TokrieShowcaseContent} from '@/lib/home-showcase';
import {NothingYet} from '@/components/public/nothing-yet';
import {DistrictSnapshotInfographic, type DistrictSnapshotStats} from '@/components/public/infographics';
import {Illustration, SectorBadge as IllustrationSectorBadge} from '@/components/illustrations';
import {CsrPortalDashboard} from './csr-portal-dashboard';
import {GalleryNewsSection} from './gallery-news-section';
import {HeroSlider} from './hero-slider';
import {HeroWelcome} from './hero-welcome';
import {PartnerLogosMarquee} from './partner-logos-marquee';
import type {VerifiedPartnerOrg} from './partner-logos-marquee';
import {SuccessStoriesSection} from './success-stories-section';
import {TakePart} from '@/components/public/tools/take-part';
import {TokrieShowcase} from './tokrie-showcase';

const HOME_SECTOR_BADGES = [
  {sector: 'education', key: 'EDUCATION', en: 'Education', hi: 'शिक्षा'},
  {sector: 'health', key: 'HEALTHCARE', en: 'Health', hi: 'स्वास्थ्य'},
  {sector: 'water', key: 'WATER_SANITATION', en: 'Water', hi: 'जल'},
  {sector: 'environment', key: 'ENVIRONMENT', en: 'Environment', hi: 'पर्यावरण'},
  {sector: 'livelihood', key: 'LIVELIHOODS', en: 'Livelihood', hi: 'आजीविका'},
] as const;

/** Scenes plus sector badges. A badge links to its project list only when that list has something in it. */
function HomeVisualStrip({locale, rows, hasScenes}: {locale: Locale; rows: PublicProjectRow[]; hasScenes: boolean}) {
  const isHi = locale === 'hi';
  const sectorsWithProjects = new Set<string>(rows.map((r) => r.sector));
  return (
    <section
      className="relative w-full min-w-0 overflow-hidden border-y border-separator-border bg-background-primary-default px-4 py-8 sm:px-6"
      aria-label={isHi ? 'विकास क्षेत्र' : 'Development sectors'}
    >
      <div className="reveal-on-scroll mx-auto flex w-full min-w-0 max-w-[1240px] flex-col gap-6">
        {hasScenes ? (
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
        ) : null}
        <ul className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
          {HOME_SECTOR_BADGES.map((item) => {
            const badge = (
              <IllustrationSectorBadge
                sector={item.sector}
                label={isHi ? item.hi : item.en}
                badgeClassName="h-10 w-14"
                width={56}
                height={36}
              />
            );
            return (
              <li key={item.sector}>
                {sectorsWithProjects.has(item.key) ? (
                  <Link
                    href={`/projects?sector=${item.key}`}
                    className="inline-flex border border-transparent px-2 py-1.5 transition-colors outline-none hover:border-portal-active hover:bg-portal-surface-tint focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                  >
                    {badge}
                  </Link>
                ) : (
                  <span className="inline-flex border border-transparent px-2 py-1.5">{badge}</span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

type HomeStats = Awaited<ReturnType<typeof getPublicStats>> & DistrictSnapshotStats;

/**
 * Landing page modeled directly on csr.gov.in for Ramgarh district and its six blocks:
 * Sections with nothing published are left out.
 * 1) Full-bleed Hero Image Slider (a drawn banner until hero photos exist)
 * 2) FY-wise Tabs + 5-Column Green KPIs + District Block Map + Sector Buttons + Top Charts
 * 3) Take part: CSR amount for companies, block picker for citizens' suggestions
 * 4) Editable Success Stories Highlight Section (toggled by IT Admin)
 * 5) News & Updates Bulletin + Interactive Photo Gallery Showcase
 * 6) Marquee of CSR Partner Logos (editable by IT Admin)
 * 7) Ramgarh की Tokrie Local Products Banner & Showcase (editable by IT Admin)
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
  const hasProjects = rows.length > 0;
  const hasHeroPhotos = heroSlides.length > 0;
  return (
    <div className="flex flex-col">
      <h1 className="sr-only">{locale === 'hi' ? 'रामगढ़ CSR कनेक्ट' : 'Ramgarh CSR Connect'}</h1>
      {hasHeroPhotos ? <HeroSlider slides={heroSlides} locale={locale} /> : <HeroWelcome locale={locale} hasProjects={hasProjects} />}
      {hasProjects ? (
        <CsrPortalDashboard rows={rows} stats={stats} partners={partners} t={t} locale={locale} />
      ) : (
        <div className="mx-auto w-full max-w-[1280px] px-4 py-10 sm:px-6">
          <NothingYet kind="projects" t={t} currentPath="/" />
        </div>
      )}
      <TakePart locale={locale} />
      <HomeVisualStrip locale={locale} rows={rows} hasScenes={hasHeroPhotos} />
      {hasProjects ? <DistrictSnapshotInfographic locale={locale} stats={stats} /> : null}
      {successStories.length > 0 ? <SuccessStoriesSection stories={successStories} locale={locale} /> : null}
      {galleryItems.length > 0 || newsItems.length > 0 ? (
        <GalleryNewsSection galleryItems={galleryItems} newsItems={newsItems} locale={locale} />
      ) : null}
      <TokrieShowcase locale={locale} content={tokrie} />
      <PartnerLogosMarquee partners={partners} partnerPortals={partnerPortals} t={t} locale={locale} />
    </div>
  );
}
