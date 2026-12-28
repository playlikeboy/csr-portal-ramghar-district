import {Suspense} from 'react';
import type {Metadata} from 'next';
import {Band} from '@/components/public/blocks';
import {NothingYet} from '@/components/public/nothing-yet';
import {Illustration, PageDecor} from '@/components/illustrations';
import {SuccessStoriesBoard, type ProjectStoryItem} from '@/components/public/success-stories-board';
import {JsonLd} from '@/components/seo/json-ld';
import {Skeleton} from '@/components/base/skeleton/skeleton';
import {PageHeader} from '@/components/ui/common';
import {getLocale, getT} from '@/lib/i18n/server';
import {breadcrumbJsonLd, collectionPageJsonLd} from '@/lib/seo';
import {publicPageMetadata} from '@/lib/seo-server';
import type {Sector} from '@/server/db/schema';
import {getPublicAwards, getPublicGallery, getPublicNews, getPublicSuccessStories} from '@/server/services/portal-content';
import {getPublicIndicators, getPublicProjectRows, getVerifiedPartnerOrgs} from '@/server/services/public';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('successStories', '/success-stories');
}

const SECTOR_FALLBACK_IMAGE: Record<Sector, string> = {
  EDUCATION: '/illustrations/covers/education.svg',
  HEALTHCARE: '/illustrations/covers/health.svg',
  NUTRITION: '/illustrations/covers/health.svg',
  WATER_SANITATION: '/illustrations/covers/water.svg',
  ENVIRONMENT: '/illustrations/covers/nature.svg',
  LIVELIHOODS: '/illustrations/covers/livelihood.svg',
  WOMEN_EMPOWERMENT: '/illustrations/covers/people.svg',
  SPORTS: '/illustrations/covers/people.svg',
  RURAL_DEVELOPMENT: '/illustrations/covers/village.svg',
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

  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const title = locale === 'hi' ? 'सफलता की कहानियाँ' : 'Success Stories';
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

  const projectStories: ProjectStoryItem[] = curatedProjects.map((p) => {
    const blockMatch = gallery.find((g) => g.blockName === p.blockName && g.category !== 'HERO');
    const fallbackSrc =
      blockMatch?.src ??
      SECTOR_FALLBACK_IMAGE[p.sector] ??
      '/illustrations/scenes/stories-people.svg';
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
  const hasAnything = [adminStories, projectStories, awards, gallery, newsItems].some((list) => list.length > 0);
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
      <JsonLd
        data={[
          breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: title}]),
          collectionPageJsonLd({
            path: '/success-stories',
            name: t.seo.successStories.title,
            description: t.seo.successStories.description,
            inLanguage: locale === 'hi' ? 'hi-IN' : 'en-IN',
          }),
        ]}
      />
      <div className="relative overflow-hidden">
        <PageDecor corners={false} className="opacity-80" />
        <div className="relative flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <PageHeader
            title={title}
            description={t.seo.successStories.description}
            breadcrumbs={[{label: t.common.home, href: '/'}, {label: title}]}
            className="min-w-0 flex-1"
          />
          <Illustration
            src="/illustrations/scenes/stories-people.svg"
            alt=""
            aria-hidden
            width={240}
            height={150}
            className="mx-auto hidden h-24 w-auto object-contain lg:block"
          />
        </div>
      </div>
      {hasAnything ? (
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-none" />}>
          <SuccessStoriesBoard
            curatedStories={adminStories}
            projectStories={projectStories}
            awards={awards}
            fieldGallery={fieldGallery.length > 0 ? fieldGallery : gallery}
            newsItems={newsItems}
            blocks={blocks}
            locale={locale}
          />
        </Suspense>
      ) : (
        <NothingYet kind="stories" t={t} />
      )}
    </Band>
  );
}
