'use client';

import {useState} from 'react';
import Link from 'next/link';
import {
  RiArrowLeftSLine,
  RiArrowRightLine,
  RiArrowRightSLine,
  RiArrowRightUpLine,
  RiAwardLine,
  RiBuilding2Line,
  RiImageLine,
  RiMapPinLine,
  RiStarLine,
} from '@remixicon/react';
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {ToneChip} from '@/components/ui/common';
import {ListPagination, usePagedList} from '@/components/ui/list-pagination';
import {useLocale} from '@/lib/i18n/client';
import type {Locale} from '@/lib/i18n/config';
import type {PublicSuccessStoryRecord} from '@/server/services/portal-content';

const CAT_LABELS: Record<string, {en: string; hi: string}> = {
  PROJECT: {en: 'Project', hi: 'परियोजना'},
  EDUCATION: {en: 'Education', hi: 'शिक्षा'},
  HEALTH: {en: 'Healthcare', hi: 'स्वास्थ्य'},
  WATER: {en: 'Water & Sanitation', hi: 'जल एवं स्वच्छता'},
  ENVIRONMENT: {en: 'Environment', hi: 'पर्यावरण'},
  LIVELIHOOD: {en: 'Livelihood', hi: 'आजीविका'},
  COMMUNITY: {en: 'Community', hi: 'समुदाय'},
  PARTNERSHIP: {en: 'Partnership', hi: 'साझेदारी'},
  OTHER: {en: 'Initiative', hi: 'पहल'},
};

export function SuccessStoriesSection({
  stories,
  locale: propLocale,
}: {
  stories: PublicSuccessStoryRecord[];
  locale: Locale;
}) {
  const ctxLocale = useLocale();
  const isHi = (ctxLocale || propLocale) === 'hi';
  const [activeStory, setActiveStory] = useState<PublicSuccessStoryRecord | null>(null);
  const [photoIdx, setPhotoIdx] = useState(0);

  const paged = usePagedList(stories, 4);
  const visible = paged.items;
  const featured = visible[0] ?? null;
  const rest = visible.slice(1);

  if (stories.length === 0 || !featured) return null;

  const activePhotos = activeStory
    ? [
        ...(activeStory.coverSrc ? [{id: 'cover', src: activeStory.coverSrc, caption: activeStory.title}] : []),
        ...activeStory.photos,
      ]
    : [];
  const safePhoto = activePhotos[photoIdx] ?? activePhotos[0] ?? null;

  const labelFor = (cat: string) => {
    const m = CAT_LABELS[cat];
    return m ? (isHi ? m.hi : m.en) : cat;
  };

  const openStory = (s: PublicSuccessStoryRecord) => {
    setActiveStory(s);
    setPhotoIdx(0);
  };

  return (
    <section
      id="success-stories"
      aria-labelledby="home-success-stories-heading"
      className="border-t border-separator-border bg-portal-surface-tint py-10"
    >
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border-button-default pb-3">
          <div className="flex flex-col gap-1">
            <span className="text-caption-1-semibold uppercase tracking-wider text-portal-active">
              {isHi ? 'ज़मीनी बदलाव एवं प्रभाव' : 'Measured Impact Across Ramgarh'}
            </span>
            <h2 id="home-success-stories-heading" className="text-title-2-semibold text-text-primary">
              {isHi ? 'सफलता की कहानियाँ' : 'CSR Success Stories'}
            </h2>
          </div>

          <Link
            href="/success-stories"
            className="inline-flex items-center gap-1.5 border border-portal-active bg-background-primary-default px-3.5 py-2 text-body-2-semibold text-portal-active transition-colors hover:bg-portal-active hover:text-portal-navy-foreground"
          >
            <RiAwardLine className="size-4" aria-hidden="true" />
            <span>{isHi ? 'सभी कहानियाँ देखें' : 'All Success Stories'}</span>
            <RiArrowRightLine className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Featured Spotlight */}
          <article className="group flex flex-col overflow-hidden border border-border-button-default bg-background-primary-default shadow-xs transition-all duration-200 hover:border-portal-active hover:shadow-md lg:col-span-6">
            <button
              type="button"
              onClick={() => openStory(featured)}
              className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden bg-background-secondary-default text-start"
            >
              {featured.coverSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={featured.coverSrc}
                  alt={isHi && featured.titleHi ? featured.titleHi : featured.title}
                  loading="lazy"
                  className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              ) : null}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent"
              />
              <span className="absolute start-3 top-3 inline-flex items-center gap-1 bg-portal-navy/90 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
                <RiStarLine className="size-3.5 text-portal-active" aria-hidden="true" />
                <span>{isHi ? 'प्रमुख कहानी' : 'Featured'}</span>
              </span>
              {featured.photos.length > 0 ? (
                <span className="absolute end-3 top-3 inline-flex items-center gap-1 border border-white/25 bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-white">
                  <RiImageLine className="size-3" aria-hidden="true" />
                  <span>{featured.photos.length + (featured.coverSrc ? 1 : 0)}</span>
                </span>
              ) : null}
              <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2 text-white">
                <span className="inline-flex items-center gap-1 text-caption-1-semibold">
                  <RiMapPinLine className="size-3.5 text-portal-active" aria-hidden="true" />
                  <span>{featured.blockName ?? (isHi ? 'रामगढ़ ज़िला' : 'Ramgarh District')}</span>
                </span>
                {featured.outcomeYear ? (
                  <span className="border border-white/25 bg-black/45 px-2 py-0.5 font-mono text-[11px]">
                    FY {featured.outcomeYear}
                  </span>
                ) : null}
              </div>
            </button>

            <div className="flex flex-1 flex-col gap-3 p-5">
              <div className="flex flex-wrap items-center gap-2">
                <ToneChip tone="info" label={labelFor(featured.category)} />
                {(isHi && featured.impactMetricHi ? featured.impactMetricHi : featured.impactMetric) ? (
                  <ToneChip
                    tone="success"
                    label={isHi && featured.impactMetricHi ? featured.impactMetricHi : featured.impactMetric!}
                  />
                ) : null}
              </div>

              <h3 className="text-title-3-semibold text-text-primary transition-colors group-hover:text-portal-active">
                <button type="button" onClick={() => openStory(featured)} className="cursor-pointer text-start hover:underline">
                  {isHi && featured.titleHi ? featured.titleHi : featured.title}
                </button>
              </h3>
              <p className="line-clamp-3 flex-1 text-body-2-regular text-text-secondary">
                {isHi && featured.summaryHi ? featured.summaryHi : featured.summary}
              </p>

              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-separator-border pt-3">
                <span className="inline-flex min-w-0 items-center gap-1.5 text-caption-1-medium text-text-secondary">
                  <RiBuilding2Line className="size-3.5 shrink-0 text-portal-active" aria-hidden="true" />
                  <span className="truncate">{featured.partnerName ?? (isHi ? 'रामगढ़ CSR प्रकोष्ठ' : 'Ramgarh CSR Cell')}</span>
                </span>
                <button
                  type="button"
                  onClick={() => openStory(featured)}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 text-caption-1-semibold text-portal-active hover:underline"
                >
                  <span>{isHi ? 'कहानी पढ़ें' : 'Read Story'}</span>
                  <RiArrowRightUpLine className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </article>

          {/* Secondary Story Stack */}
          <div className="flex flex-col gap-3 lg:col-span-6">
            {rest.map((story) => {
              const title = isHi && story.titleHi ? story.titleHi : story.title;
              const summary = isHi && story.summaryHi ? story.summaryHi : story.summary;
              const metric = isHi && story.impactMetricHi ? story.impactMetricHi : story.impactMetric;
              return (
                <article
                  key={story.id}
                  className="group flex flex-1 flex-col overflow-hidden border border-border-button-default bg-background-primary-default shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-portal-active hover:shadow-sm sm:flex-row"
                >
                  <button
                    type="button"
                    onClick={() => openStory(story)}
                    className="relative aspect-[16/10] w-full shrink-0 cursor-pointer overflow-hidden bg-background-secondary-default sm:aspect-auto sm:w-44"
                  >
                    {story.coverSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={story.coverSrc}
                        alt={title}
                        loading="lazy"
                        className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : null}
                    {story.photos.length > 0 ? (
                      <span className="absolute end-2 top-2 inline-flex items-center gap-0.5 bg-portal-navy/90 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        <RiImageLine className="size-3" aria-hidden="true" />
                        {story.photos.length + (story.coverSrc ? 1 : 0)}
                      </span>
                    ) : null}
                  </button>

                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 p-4">
                    <div className="flex flex-col gap-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <ToneChip tone="info" label={labelFor(story.category)} />
                        {story.blockName ? (
                          <span className="text-caption-1-medium text-text-tertiary">{story.blockName}</span>
                        ) : null}
                      </div>
                      <h3 className="line-clamp-2 text-body-semibold text-text-primary group-hover:text-portal-active">
                        <button type="button" onClick={() => openStory(story)} className="cursor-pointer text-start hover:underline">
                          {title}
                        </button>
                      </h3>
                      <p className="line-clamp-2 text-caption-1-regular text-text-secondary">{summary}</p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-separator-border pt-2">
                      <span className="truncate text-caption-1-semibold text-portal-kpi-accent">{metric ?? story.partnerName ?? ''}</span>
                      <button
                        type="button"
                        onClick={() => openStory(story)}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1 text-caption-1-semibold text-portal-active hover:underline"
                      >
                        <span>{isHi ? 'देखें' : 'Read'}</span>
                        <RiArrowRightUpLine className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
        <ListPagination
          page={paged.page}
          totalPages={paged.totalPages}
          total={paged.total}
          pageSize={paged.pageSize}
          onChange={paged.setPage}
          isHi={isHi}
        />
      </div>

      {/* Story Detail + Multi-Photo Lightbox Modal */}
      <Modal isOpen={activeStory !== null} onOpenChange={(o) => !o && setActiveStory(null)} size="xl" isDismissable>
        {activeStory ? (
          <>
            <ModalHeader
              title={isHi && activeStory.titleHi ? activeStory.titleHi : activeStory.title}
              description={[labelFor(activeStory.category), activeStory.blockName, activeStory.partnerName, activeStory.outcomeYear ? `FY ${activeStory.outcomeYear}` : null]
                .filter(Boolean)
                .join(' · ')}
            />
            <ModalBody>
              <div className="flex flex-col gap-4">
                {safePhoto ? (
                  <div className="flex flex-col gap-2">
                    <div className="relative overflow-hidden border border-border-button-default bg-background-secondary-default">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={safePhoto.src} alt={safePhoto.caption || activeStory.title} className="max-h-[45dvh] w-full object-contain" />
                      {activePhotos.length > 1 ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setPhotoIdx((i) => (i - 1 + activePhotos.length) % activePhotos.length)}
                            aria-label="Previous photo"
                            className="absolute start-2 top-1/2 inline-flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center bg-portal-navy/85 text-white hover:bg-portal-active"
                          >
                            <RiArrowLeftSLine className="size-5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPhotoIdx((i) => (i + 1) % activePhotos.length)}
                            aria-label="Next photo"
                            className="absolute end-2 top-1/2 inline-flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center bg-portal-navy/85 text-white hover:bg-portal-active"
                          >
                            <RiArrowRightSLine className="size-5" aria-hidden="true" />
                          </button>
                        </>
                      ) : null}
                    </div>
                    {activePhotos.length > 1 ? (
                      <div className="flex gap-1.5 overflow-x-auto">
                        {activePhotos.map((p, idx) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setPhotoIdx(idx)}
                            className={`h-12 w-20 shrink-0 cursor-pointer overflow-hidden border-2 ${idx === photoIdx ? 'border-portal-active opacity-100' : 'border-transparent opacity-60 hover:opacity-100'}`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={p.src} alt="" className="size-full object-cover" />
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {(isHi && activeStory.impactMetricHi ? activeStory.impactMetricHi : activeStory.impactMetric) ? (
                  <div className="border-s-2 border-portal-kpi-accent bg-portal-surface-tint px-4 py-2.5 text-body-2-semibold text-portal-kpi-accent">
                    {isHi && activeStory.impactMetricHi ? activeStory.impactMetricHi : activeStory.impactMetric}
                  </div>
                ) : null}

                <p className="text-body-medium text-text-primary">
                  {isHi && activeStory.summaryHi ? activeStory.summaryHi : activeStory.summary}
                </p>

                {(isHi && activeStory.storyBodyHi ? activeStory.storyBodyHi : activeStory.storyBody) ? (
                  <p className="whitespace-pre-line text-body-regular leading-relaxed text-text-secondary">
                    {isHi && activeStory.storyBodyHi ? activeStory.storyBodyHi : activeStory.storyBody}
                  </p>
                ) : null}
              </div>
            </ModalBody>
            <ModalFooter>
              <div className="flex w-full flex-wrap items-center justify-between gap-2">
                <ButtonLink href="/success-stories" variant="secondary" size="small" trailingIcon={RiArrowRightLine}>
                  {isHi ? 'सभी सफलता की कहानियाँ' : 'Explore All Stories'}
                </ButtonLink>
                <div className="flex items-center gap-2">
                  {activeStory.projectSlug ? (
                    <ButtonLink href={`/projects/${activeStory.projectSlug}`} variant="primary" size="small" trailingIcon={RiArrowRightUpLine}>
                      {isHi ? 'परियोजना रिकॉर्ड खोलें' : 'View Project Record'}
                    </ButtonLink>
                  ) : null}
                  <Button variant="ghost" size="small" onClick={() => setActiveStory(null)}>
                    {isHi ? 'बंद करें' : 'Close'}
                  </Button>
                </div>
              </div>
            </ModalFooter>
          </>
        ) : null}
      </Modal>
    </section>
  );
}
