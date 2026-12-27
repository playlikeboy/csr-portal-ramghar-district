'use client';

import {useEffect, useMemo, useState} from 'react';
import Link from 'next/link';
import {
  RiArrowLeftSLine,
  RiArrowRightLine,
  RiArrowRightSLine,
  RiArrowRightUpLine,
  RiAwardLine,
  RiCalendarLine,
  RiFilePdfLine,
  RiFullscreenLine,
  RiImageLine,
  RiMapPinLine,
  RiNotification3Line,
} from '@remixicon/react';
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {EmptyStateCard, ToneChip} from '@/components/ui/common';
import {ListPagination, usePagedList} from '@/components/ui/list-pagination';
import {formatDate} from '@/lib/format';
import {useLocale} from '@/lib/i18n/client';
import type {Locale} from '@/lib/i18n/config';
import type {PublicGalleryRecord} from '@/server/services/portal-content';
import type {PublicNewsRow} from '@/components/public/news-board';
import {cx} from '@/utils/cx';

const NEWS_CAT_META: Record<
  string,
  {en: string; hi: string; tone: 'neutral' | 'info' | 'warning' | 'success' | 'accent'}
> = {
  ANNOUNCEMENT: {en: 'Announcement', hi: 'घोषणा', tone: 'accent'},
  UPDATE: {en: 'Update', hi: 'अपडेट', tone: 'success'},
  CIRCULAR: {en: 'Circular', hi: 'परिपत्र', tone: 'info'},
  NOTICE: {en: 'Notice', hi: 'सूचना', tone: 'warning'},
  EVENT: {en: 'Event', hi: 'कार्यक्रम', tone: 'accent'},
  PRESS_RELEASE: {en: 'Press Release', hi: 'प्रेस विज्ञप्ति', tone: 'info'},
};

const GALLERY_CAT_LABELS: Record<string, {en: string; hi: string}> = {
  ALL: {en: 'All', hi: 'सभी'},
  HERO: {en: 'Highlights', hi: 'प्रमुख'},
  DISTRICT: {en: 'Landmarks', hi: 'धरोहर'},
  PROJECT: {en: 'Projects', hi: 'परियोजनाएँ'},
  EVENT: {en: 'Events', hi: 'कार्यक्रम'},
  AWARD: {en: 'Awards', hi: 'पुरस्कार'},
  EDUCATION: {en: 'Education', hi: 'शिक्षा'},
  HEALTH: {en: 'Health', hi: 'स्वास्थ्य'},
  WATER: {en: 'Water', hi: 'जल'},
  LIVELIHOOD: {en: 'Livelihood', hi: 'आजीविका'},
  INFRASTRUCTURE: {en: 'Infra', hi: 'अवसंरचना'},
};

const MAX_NEWS_HOME = 5;
const MAX_GALLERY_HOME = 6;

export function GalleryNewsSection({
  galleryItems,
  newsItems,
  locale: propLocale,
}: {
  galleryItems: PublicGalleryRecord[];
  newsItems: PublicNewsRow[];
  locale: Locale;
}) {
  const ctxLocale = useLocale();
  const isHi = (ctxLocale || propLocale) === 'hi';
  const [selectedCat, setSelectedCat] = useState<string>('ALL');
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const pagedNews = usePagedList(newsItems, MAX_NEWS_HOME);
  const visibleNews = pagedNews.items;

  const categories = useMemo(() => {
    const present = Array.from(new Set(galleryItems.map((i) => i.category)));
    return ['ALL', ...present.slice(0, 5)];
  }, [galleryItems]);

  const filteredGallery = useMemo(() => {
    return selectedCat === 'ALL' ? galleryItems : galleryItems.filter((g) => g.category === selectedCat);
  }, [galleryItems, selectedCat]);
  const pagedGallery = usePagedList(filteredGallery, MAX_GALLERY_HOME);

  const activePhoto = activeIdx !== null ? filteredGallery[activeIdx] ?? null : null;

  useEffect(() => {
    if (activeIdx === null || filteredGallery.length <= 1) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveIdx((i) => (i === null ? 0 : (i - 1 + filteredGallery.length) % filteredGallery.length));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveIdx((i) => (i === null ? 0 : (i + 1) % filteredGallery.length));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIdx, filteredGallery.length]);

  const galleryLabel = (cat: string) => {
    const entry = GALLERY_CAT_LABELS[cat];
    return entry ? (isHi ? entry.hi : entry.en) : cat;
  };

  return (
    <section
      id="gallery-and-news"
      aria-labelledby="gallery-news-heading"
      className="border-t border-separator-border bg-background-primary-default py-10"
    >
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-4 sm:px-6">
        {/* Section Header */}
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border-button-default pb-3">
          <div className="flex flex-col gap-1">
            <span className="text-caption-1-semibold uppercase tracking-wider text-portal-active">
              {isHi ? 'ज़िला CSR बुलेटिन एवं दृश्य संग्रह' : 'District CSR Bulletin & Visual Archive'}
            </span>
            <h2 id="gallery-news-heading" className="text-title-2-semibold text-text-primary">
              {isHi ? 'समाचार, सूचनाएँ एवं फ़ोटो गैलरी' : 'News, Updates & Photo Gallery'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/success-stories"
              className="inline-flex items-center gap-1.5 border border-portal-active bg-portal-surface-tint px-3.5 py-2 text-body-2-semibold text-portal-active outline-none transition-colors hover:bg-portal-active hover:text-portal-navy-foreground focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              <RiAwardLine className="size-4" aria-hidden="true" />
              <span>{isHi ? 'सफलता की कहानियाँ' : 'Success Stories'}</span>
              <RiArrowRightLine className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Two-Column Bulletin + Gallery Showcase */}
        <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
          {/* News & Updates Column */}
          <div className="flex flex-col overflow-hidden border border-border-button-default bg-portal-surface-tint shadow-xs lg:col-span-5">
            <div className="flex items-center justify-between gap-2 bg-portal-panel-header px-4 py-3 text-portal-panel-header-text">
              <div className="flex min-w-0 items-center gap-2">
                <RiNotification3Line className="size-4 shrink-0" aria-hidden="true" />
                <h3 className="truncate text-body-medium font-semibold">
                  {isHi ? 'ताज़ा समाचार एवं परिपत्र' : 'Latest News & Circulars'}
                </h3>
                <span className="shrink-0 border border-white/25 bg-white/15 px-1.5 py-0.5 font-mono text-[11px] tabular-nums">
                  {newsItems.length}
                </span>
              </div>
              <Link
                href="/news"
                className="inline-flex shrink-0 items-center gap-1 text-caption-1-semibold text-white/95 hover:text-white hover:underline"
              >
                <span>{isHi ? 'सभी देखें' : 'View all'}</span>
                <RiArrowRightLine className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="flex flex-1 flex-col p-3.5">
              {visibleNews.length === 0 ? (
                <EmptyStateCard
                  title={isHi ? 'अभी कोई समाचार प्रकाशित नहीं है' : 'No updates published yet'}
                  description={
                    isHi
                      ? 'ज़िला CSR प्रकोष्ठ द्वारा जारी नई सूचनाएँ यहाँ दिखाई देंगी।'
                      : 'Circulars and public notices from the District CSR Cell will appear here.'
                  }
                />
              ) : (
                <ul className="flex flex-1 flex-col divide-y divide-separator-border border border-border-button-default bg-background-primary-default">
                  {visibleNews.map((item) => {
                    const meta = NEWS_CAT_META[item.category] ?? NEWS_CAT_META.UPDATE;
                    const title = isHi && item.titleHi ? item.titleHi : item.title;
                    const summary = isHi && item.summaryHi ? item.summaryHi : item.summary;

                    return (
                      <li key={item.id} className="group relative transition-colors hover:bg-portal-surface-tint">
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-0 start-0 w-1 origin-top scale-y-0 bg-portal-active transition-transform duration-150 group-hover:scale-y-100"
                        />
                        <article className="flex flex-col gap-1.5 p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <ToneChip tone={meta.tone} label={isHi ? meta.hi : meta.en} />
                              {item.isPinned ? <ToneChip tone="warning" label={isHi ? 'प्रमुख' : 'Pinned'} /> : null}
                              {item.attachmentSrc ? (
                                <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-portal-active">
                                  <RiFilePdfLine className="size-3" aria-hidden="true" />
                                  <span>{isHi ? 'संलग्नक' : 'File'}</span>
                                </span>
                              ) : null}
                            </div>
                            <span className="inline-flex items-center gap-1 text-caption-1-regular text-text-tertiary tabular-nums">
                              <RiCalendarLine className="size-3.5 shrink-0" aria-hidden="true" />
                              <span>{formatDate(item.publishedDate)}</span>
                            </span>
                          </div>

                          <h4 className="line-clamp-2 text-body-2-semibold text-text-primary transition-colors group-hover:text-portal-active">
                            <Link href={`/news/${item.id}`} className="hover:underline">
                              {title}
                            </Link>
                          </h4>
                          <p className="line-clamp-2 text-caption-1-regular text-text-secondary">{summary}</p>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-caption-1-regular text-text-tertiary">
                            <span className="truncate font-mono text-[11px]">{item.referenceCode ?? ''}</span>
                            <Link
                              href={`/news/${item.id}`}
                              className="inline-flex shrink-0 items-center gap-1 font-semibold text-portal-active hover:underline"
                            >
                              <span>{isHi ? 'विवरण पढ़ें' : 'Read details'}</span>
                              <RiArrowRightUpLine className="size-3.5" aria-hidden="true" />
                            </Link>
                          </div>
                        </article>
                      </li>
                    );
                  })}
                </ul>
              )}
              {newsItems.length > 0 ? (
                <ListPagination
                  page={pagedNews.page}
                  totalPages={pagedNews.totalPages}
                  total={pagedNews.total}
                  pageSize={pagedNews.pageSize}
                  onChange={pagedNews.setPage}
                  isHi={isHi}
                />
              ) : null}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-caption-1-semibold">
                <Link href="/news" className="inline-flex items-center gap-1 text-portal-active hover:underline">
                  <span>{isHi ? 'सभी सूचनाएँ एवं परिपत्र पढ़ें' : 'All circulars & announcements'}</span>
                  <RiArrowRightLine className="size-3.5" aria-hidden="true" />
                </Link>
                <Link href="/awards" className="text-text-secondary hover:text-portal-active hover:underline">
                  {isHi ? 'CSR पुरस्कार →' : 'CSR Awards →'}
                </Link>
              </div>
            </div>
          </div>

          {/* Photo Gallery Column */}
          <div className="flex flex-col overflow-hidden border border-border-button-default bg-portal-surface-tint shadow-xs lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-portal-navy px-4 py-3 text-portal-navy-foreground">
              <div className="flex min-w-0 items-center gap-2">
                <RiImageLine className="size-4 shrink-0 text-portal-active" aria-hidden="true" />
                <h3 className="truncate text-body-medium font-semibold">
                  {isHi ? 'रामगढ़ फ़ोटो गैलरी एवं क्षेत्रीय कार्य' : 'Ramgarh Photo Gallery & Field Highlights'}
                </h3>
                <span className="shrink-0 border border-white/25 bg-white/10 px-1.5 py-0.5 font-mono text-[11px] tabular-nums">
                  {galleryItems.length}
                </span>
              </div>
              <Link
                href="/gallery"
                className="inline-flex shrink-0 items-center gap-1 text-caption-1-semibold text-white/95 hover:text-white hover:underline"
              >
                <span>{isHi ? 'पूरी गैलरी' : 'Open gallery'}</span>
                <RiArrowRightLine className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="flex flex-1 flex-col gap-3 p-3.5">
              {/* Category Quick Tabs */}
              {categories.length > 2 ? (
                <div
                  role="tablist"
                  aria-label={isHi ? 'गैलरी श्रेणी फ़िल्टर' : 'Filter gallery highlights'}
                  className="flex flex-wrap items-center gap-1.5"
                >
                  {categories.map((cat) => {
                    const active = selectedCat === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setSelectedCat(cat);
                          setActiveIdx(null);
                        }}
                        className={cx(
                          'cursor-pointer border px-2.5 py-1 text-caption-1-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
                          active
                            ? 'border-portal-active bg-portal-active text-portal-navy-foreground'
                            : 'border-border-button-default bg-background-primary-default text-text-secondary hover:border-portal-active hover:text-text-primary',
                        )}
                      >
                        {galleryLabel(cat)}
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {filteredGallery.length === 0 ? (
                <EmptyStateCard
                  title={isHi ? 'इस श्रेणी में कोई फ़ोटो नहीं मिली' : 'No photos in this category'}
                  description={isHi ? 'अन्य श्रेणी चुनें या पूरी गैलरी खोलें।' : 'Choose another category or open the full gallery.'}
                />
              ) : (
                <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {pagedGallery.items.map((photo) => {
                    const idx = filteredGallery.findIndex((x) => x.id === photo.id);
                    const title = isHi && photo.titleHi ? photo.titleHi : photo.title;
                    return (
                      <button
                        key={photo.id}
                        type="button"
                        onClick={() => setActiveIdx(idx)}
                        aria-label={`${isHi ? 'बड़ा दृश्य देखें' : 'Preview photo'}: ${title}`}
                        className="group flex h-full cursor-pointer flex-col overflow-hidden border border-border-button-default bg-background-primary-default text-start shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-portal-active hover:shadow-md outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                      >
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-background-secondary-default">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photo.src}
                            alt={title}
                            loading="lazy"
                            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/65 to-transparent"
                          />
                          <span className="pointer-events-none absolute start-2 top-2 border border-white/25 bg-portal-navy/85 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                            {galleryLabel(photo.category)}
                          </span>
                          <span className="pointer-events-none absolute end-2 bottom-2 inline-flex size-7 items-center justify-center border border-white/30 bg-portal-navy/90 text-white opacity-0 transition-opacity group-hover:opacity-100">
                            <RiFullscreenLine className="size-3.5" aria-hidden="true" />
                          </span>
                        </div>

                        <div className="flex flex-1 flex-col justify-between gap-1.5 p-2.5">
                          <span className="line-clamp-2 text-caption-1-semibold leading-snug text-text-primary transition-colors group-hover:text-portal-active">
                            {title}
                          </span>
                          {photo.blockName ? (
                            <span className="inline-flex items-center gap-1 text-[11px] text-text-tertiary">
                              <RiMapPinLine className="size-3 shrink-0 text-portal-active" aria-hidden="true" />
                              <span className="truncate">{photo.blockName}</span>
                            </span>
                          ) : null}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
              {filteredGallery.length > 0 ? (
                <ListPagination
                  page={pagedGallery.page}
                  totalPages={pagedGallery.totalPages}
                  total={pagedGallery.total}
                  pageSize={pagedGallery.pageSize}
                  onChange={pagedGallery.setPage}
                  isHi={isHi}
                />
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-caption-1-semibold">
                <span className="font-normal text-text-tertiary">
                  {isHi ? 'किसी भी फ़ोटो पर क्लिक करके बड़ा दृश्य देखें' : 'Click any photo to open the lightbox viewer'}
                </span>
                <Link href="/gallery" className="inline-flex items-center gap-1 text-portal-active hover:underline">
                  <span>
                    {isHi ? `सभी ${galleryItems.length} फ़ोटो देखें` : `Browse all ${galleryItems.length} photos`}
                  </span>
                  <RiArrowRightLine className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox Modal */}
      <Modal
        isOpen={activePhoto !== null}
        onOpenChange={(open: boolean) => !open && setActiveIdx(null)}
        size="xl"
        isDismissable
      >
        {activePhoto ? (
          <>
            <ModalHeader
              title={`${(activeIdx ?? 0) + 1} / ${filteredGallery.length} · ${isHi && activePhoto.titleHi ? activePhoto.titleHi : activePhoto.title}`}
              description={
                [galleryLabel(activePhoto.category), activePhoto.blockName, activePhoto.sourceCredit]
                  .filter(Boolean)
                  .join(' · ') || undefined
              }
            />
            <ModalBody>
              <div className="flex flex-col gap-3">
                <div className="overflow-hidden border border-border-button-default bg-background-secondary-default">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activePhoto.src}
                    alt={isHi && activePhoto.titleHi ? activePhoto.titleHi : activePhoto.title}
                    className="max-h-[55dvh] w-full object-contain"
                  />
                </div>
                {(isHi && activePhoto.captionHi ? activePhoto.captionHi : activePhoto.caption) ? (
                  <p className="text-body-2-regular text-text-secondary">
                    {isHi && activePhoto.captionHi ? activePhoto.captionHi : activePhoto.caption}
                  </p>
                ) : null}
              </div>
            </ModalBody>
            <ModalFooter>
              <div className="flex w-full flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="small"
                    leadingIcon={RiArrowLeftSLine}
                    disabled={filteredGallery.length <= 1}
                    onClick={() =>
                      setActiveIdx((i) => (i === null ? 0 : (i - 1 + filteredGallery.length) % filteredGallery.length))
                    }
                  >
                    {isHi ? 'पिछला' : 'Previous'}
                  </Button>
                  <Button
                    variant="secondary"
                    size="small"
                    trailingIcon={RiArrowRightSLine}
                    disabled={filteredGallery.length <= 1}
                    onClick={() => setActiveIdx((i) => (i === null ? 0 : (i + 1) % filteredGallery.length))}
                  >
                    {isHi ? 'अगला' : 'Next'}
                  </Button>
                </div>
                <div className="flex items-center gap-2">
                  <ButtonLink href="/gallery" variant="primary" size="small" trailingIcon={RiArrowRightUpLine}>
                    {isHi ? 'पूरी गैलरी खोलें' : 'Full Gallery'}
                  </ButtonLink>
                  <Button variant="ghost" size="small" onClick={() => setActiveIdx(null)}>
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
