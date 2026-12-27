import {Suspense} from 'react';
import type {Metadata} from 'next';
import {Band} from '@/components/public/blocks';
import {Illustration, PageDecor} from '@/components/illustrations';
import {SuccessStoriesBoard, type ProjectStoryItem} from '@/components/public/success-stories-board';
import {GALLERY_SLIDES} from '@/components/public/home/gallery-slides';
import {JsonLd} from '@/components/seo/json-ld';
import {Skeleton} from '@/components/base/skeleton/skeleton';
import {PageHeader} from '@/components/ui/common';
import {DEFAULT_LOCALE} from '@/lib/i18n/config';
import {getStaticT} from '@/lib/i18n/server';
import {breadcrumbJsonLd, buildPageMetadata} from '@/lib/seo';
import type {Sector} from '@/server/db/schema';
import {getPublicAwards, getPublicGallery, getPublicNews, getPublicSuccessStories} from '@/server/services/portal-content';
import {getPublicIndicators, getPublicProjectRows, getVerifiedPartnerOrgs} from '@/server/services/public';

export const dynamic = 'force-dynamic';

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    path: '/success-stories',
    title: 'Success Stories',
    description:
      'Completed and ongoing CSR project stories, award citations, community field initiatives, and impact milestones across Ramgarh district.',
    locale: DEFAULT_LOCALE,
  });
}

const SECTOR_FALLBACK_IMAGE: Record<Sector, string> = {
  EDUCATION: '/gallery/ramgarh-hunar-gola.jpg',
  HEALTHCARE: '/gallery/ramgarh-nikshay-mitra.jpg',
  NUTRITION: '/gallery/ramgarh-nikshay-mitra.jpg',
  WATER_SANITATION: '/gallery/damodar-rajrappa.webp',
  ENVIRONMENT: '/gallery/ramgarh-damodar-plantation.jpg',
  LIVELIHOODS: '/gallery/ramgarh-hunar-gola.jpg',
  WOMEN_EMPOWERMENT: '/gallery/ramgarh-aamotsav-fair.jpg',
  SPORTS: '/gallery/ramgarh-sports-day.jpg',
  RURAL_DEVELOPMENT: '/gallery/ramgarh-block-office.jpg',
};

const STORY_STATUS_PRIORITY: Record<string, number> = {
  COMPLETED: 0,
  CLOSED: 1,
  IMPLEMENTATION: 2,
  PARTNERSHIP_FORMALIZED: 3,
};

export default async function SuccessStoriesPage() {
  const [adminStories, projects, indicators, orgs, awards, gallery, newsItems] = await Promise.all([
    getPublicSuccessStories(),
    getPublicProjectRows(),
    getPublicIndicators(),
    getVerifiedPartnerOrgs(),
    getPublicAwards(),
    getPublicGallery(),
    getPublicNews(),
  ]);

  const t = getStaticT(DEFAULT_LOCALE);
  const orgNameMap = new Map(orgs.map((o) => [o.id, o.name]));
  const indicatorsByProject = new Map<string, typeof indicators>();
  for (const ind of indicators) {
    const arr = indicatorsByProject.get(ind.projectId) ?? [];
    arr.push(ind);
    indicatorsByProject.set(ind.projectId, arr);
  }

  // Pick meaningful district project stories (prioritizing completed and active implementations, omitting E2E test rows)
  const curatedProjects = projects
    .filter((p) => p.status in STORY_STATUS_PRIORITY && !p.slug.startsWith('e2e-'))
    .sort((a, b) => {
      const pa = STORY_STATUS_PRIORITY[a.status] ?? 9;
      const pb = STORY_STATUS_PRIORITY[b.status] ?? 9;
      if (pa !== pb) return pa - pb;
      return (b.targetBeneficiaries ?? 0) - (a.targetBeneficiaries ?? 0);
    });

  const projectStories: ProjectStoryItem[] = curatedProjects.map((p, idx) => {
    const blockMatch = gallery.find((g) => g.blockName === p.blockName && g.category !== 'HERO');
    const fallbackSrc =
      blockMatch?.src ??
      SECTOR_FALLBACK_IMAGE[p.sector] ??
      GALLERY_SLIDES[idx % GALLERY_SLIDES.length]?.src ??
      '/gallery/patratu-valley.webp';
    const projInds = (indicatorsByProject.get(p.id) ?? []).map((i) => ({
      id: i.id,
      name: i.name,
      unit: i.unit,
      baseline: i.baseline,
      target: i.target,
      actual: i.actual,
      periodEnd: i.periodEnd,
    }));

    return {
      id: p.id,
      slug: p.slug,
      referenceNumber: p.referenceNumber,
      title: p.title,
      sector: p.sector,
      status: p.status,
      blockName: p.blockName,
      blockNameHi: p.blockNameHi,
      departmentName: p.departmentName,
      summary: p.needStatement,
      estimatedBudget: p.estimatedBudget,
      verifiedSpent: p.fin.verified,
      committed: p.fin.commit,
      targetBeneficiaries: p.targetBeneficiaries,
      progressPct: p.progressPct,
      fy: p.fy,
      partnerNames: p.partnerOrgIds.map((id) => orgNameMap.get(id)).filter((n): n is string => Boolean(n)),
      indicators: projInds,
      imageSrc: fallbackSrc,
      imageAlt: blockMatch?.title ?? `${p.title} (${p.blockName})`,
    };
  });

  const fieldGallery = gallery.filter((g) => g.category !== 'HERO');
  const blocks = Array.from(
    new Set([
      ...adminStories.map((s) => s.blockName).filter((b): b is string => Boolean(b)),
      ...projectStories.map((p) => p.blockName),
      ...awards.map((a) => a.blockName).filter((b): b is string => Boolean(b)),
      ...fieldGallery.map((g) => g.blockName).filter((b): b is string => Boolean(b)),
    ]),
  ).sort();

  return (
    <Band>
      <JsonLd data={breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: 'Success Stories'}])} />
      <div className="relative overflow-hidden">
        <PageDecor corners={false} className="opacity-80" />
        <div className="relative flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <PageHeader
            title="Success Stories"
            description="Measurable CSR project outcomes, award-winning partnerships, community initiatives, and milestones across Ramgarh district."
            breadcrumbs={[{label: t.common.home, href: '/'}, {label: 'Success Stories'}]}
            className="min-w-0 flex-1"
          />
          <Illustration
            src="/illustrations/nature/growth-scene.svg"
            alt=""
            aria-hidden
            width={240}
            height={150}
            className="mx-auto hidden h-24 w-auto object-contain lg:block"
          />
        </div>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-none" />}>
        <SuccessStoriesBoard
          curatedStories={adminStories}
          projectStories={projectStories}
          awards={awards}
          fieldGallery={fieldGallery.length > 0 ? fieldGallery : gallery}
          newsItems={newsItems}
          blocks={blocks}
          locale={DEFAULT_LOCALE}
        />
      </Suspense>
    </Band>
  );
}
