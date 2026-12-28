'use client';

import {useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent} from 'react';
import Link from 'next/link';
import {
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiArrowRightUpLine,
  RiFilter3Line,
  RiFullscreenLine,
  RiImageLine,
  RiMapPinLine,
  RiPauseFill,
  RiPlayFill,
  RiRestartLine,
} from '@remixicon/react';
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {Checkbox} from '@/components/base/checkbox/checkbox';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {SearchField} from '@/components/base/search-field/search-field';
import {Select, SelectItem} from '@/components/base/select/select';
import {EmptyStateCard, PortalPanel, ToneChip} from '@/components/ui/common';
import {ListPagination, usePagedList} from '@/components/ui/list-pagination';
import type {Locale} from '@/lib/i18n/config';
import {useLocale} from '@/lib/i18n/client';
import type {PublicGalleryRecord} from '@/server/services/portal-content';
import {cx} from '@/utils/cx';

const CATEGORY_LABELS: Record<string, {en: string; hi: string}> = {
  ALL: {en: 'All Photos', hi: 'सभी फ़ोटो'},
  HERO: {en: 'Hero Highlights', hi: 'मुख्य झलकियाँ'},
  DISTRICT: {en: 'District Landmark', hi: 'ज़िला धरोहर'},
  PROJECT: {en: 'CSR Project Site', hi: 'CSR कार्य स्थल'},
  EVENT: {en: 'District Event', hi: 'ज़िला कार्यक्रम'},
  AWARD: {en: 'CSR Award', hi: 'CSR पुरस्कार'},
  EDUCATION: {en: 'Education', hi: 'शिक्षा'},
  HEALTH: {en: 'Health', hi: 'स्वास्थ्य'},
  WATER: {en: 'Water & Sanitation', hi: 'जल एवं स्वच्छता'},
  LIVELIHOOD: {en: 'Livelihood', hi: 'आजीविका'},
  INFRASTRUCTURE: {en: 'Infrastructure', hi: 'बुनियादी ढाँचा'},
};

const SLIDE_INTERVAL_MS = 5500;

function photoTitle(item: PublicGalleryRecord, isHi: boolean) {
  return isHi && item.titleHi ? item.titleHi : item.title;
}

function photoCaption(item: PublicGalleryRecord, isHi: boolean) {
  return isHi && item.captionHi ? item.captionHi : item.caption;
}

export function GalleryGrid({items, locale: propLocale}: {items: PublicGalleryRecord[]; locale: Locale}) {
  const ctxLocale = useLocale();
  const isHi = (ctxLocale || propLocale) === 'hi';
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedBlock, setSelectedBlock] = useState<string>('__all__');
  const [query, setQuery] = useState('');
  const [heroOnly, setHeroOnly] = useState(false);

  const [slideIdx, setSlideIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHeld, setIsHeld] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const swipeStartX = useRef<number | null>(null);
  const filmRailRef = useRef<HTMLDivElement>(null);

  const categories = useMemo(() => {
    const present = Array.from(new Set(items.map((i) => i.category)));
    return ['ALL', ...present];
  }, [items]);

  const blocks = useMemo(
    () => Array.from(new Set(items.map((i) => i.blockName).filter((x): x is string => Boolean(x)))).sort(),
    [items],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCategory !== 'ALL' && item.category !== selectedCategory) return false;
      if (selectedBlock !== '__all__' && item.blockName !== selectedBlock) return false;
      if (heroOnly && !item.showInHero) return false;
      if (q) {
        const hay = `${item.title} ${item.titleHi ?? ''} ${item.caption ?? ''} ${item.captionHi ?? ''} ${item.blockName ?? ''} ${item.sourceCredit ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, selectedCategory, selectedBlock, heroOnly, query]);
  const paged = usePagedList(filtered, 12);

  const safeSlideIdx = filtered.length > 0 ? slideIdx % filtered.length : 0;
  const currentSlide = filtered[safeSlideIdx] ?? null;
  const prevSlide = filtered.length > 1 ? filtered[(safeSlideIdx - 1 + filtered.length) % filtered.length] : null;
  const nextSlide = filtered.length > 1 ? filtered[(safeSlideIdx + 1) % filtered.length] : null;
  const activeItem = activeIdx !== null ? filtered[activeIdx] ?? null : null;

  const labelFor = (cat: string) => {
    const entry = CATEGORY_LABELS[cat];
    return entry ? (isHi ? entry.hi : entry.en) : cat;
  };

  const hasFilters = selectedCategory !== 'ALL' || selectedBlock !== '__all__' || query.trim() !== '' || heroOnly;
  const resetFilters = () => {
    setSelectedCategory('ALL');
    setSelectedBlock('__all__');
    setQuery('');
    setHeroOnly(false);
    setSlideIdx(0);
    setActiveIdx(null);
  };

  const goSlide = useCallback(
    (next: number) => {
      if (filtered.length === 0) return;
      setSlideIdx(((next % filtered.length) + filtered.length) % filtered.length);
    },
    [filtered.length],
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) setIsPlaying(false);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  useEffect(() => {
    if (!isPlaying || isHeld || activeIdx !== null || filtered.length <= 1 || reducedMotion) return;
    const timer = window.setTimeout(() => goSlide(safeSlideIdx + 1), SLIDE_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [isPlaying, isHeld, activeIdx, filtered.length, safeSlideIdx, goSlide, reducedMotion]);

  useEffect(() => {
    if (activeIdx === null || filtered.length <= 1) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveIdx((i) => (i === null ? 0 : (i - 1 + filtered.length) % filtered.length));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveIdx((i) => (i === null ? 0 : (i + 1) % filtered.length));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIdx, filtered.length]);

  useEffect(() => {
    const rail = filmRailRef.current;
    const active = rail?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!rail || !active) return;
    // Scroll only the thumbnail rail; scrollIntoView would also move the page under the reader.
    const left = active.offsetLeft - (rail.clientWidth - active.clientWidth) / 2;
    rail.scrollTo({left: Math.max(0, left), behavior: reducedMotion ? 'auto' : 'smooth'});
  }, [safeSlideIdx, reducedMotion]);

  const categoryRails = useMemo(() => {
    if (hasFilters) return [];
    return categories
      .filter((cat) => cat !== 'ALL')
      .map((cat) => ({cat, photos: items.filter((item) => item.category === cat)}))
      .filter((group) => group.photos.length >= 2);
  }, [categories, hasFilters, items]);

  const handleSwipeDown = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') swipeStartX.current = e.clientX;
  };

  const handleSwipeUp = (e: PointerEvent<HTMLElement>) => {
    if (swipeStartX.current === null) return;
    const dx = e.clientX - swipeStartX.current;
    swipeStartX.current = null;
    if (Math.abs(dx) > 40) goSlide(safeSlideIdx + (dx < 0 ? 1 : -1));
  };

  const onStageKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goSlide(safeSlideIdx + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goSlide(safeSlideIdx - 1);
    }
  };

  const openPhoto = (id: string) => {
    const idx = filtered.findIndex((item) => item.id === id);
    if (idx < 0) return;
    setSlideIdx(idx);
    setActiveIdx(idx);
  };

  if (items.length === 0) return null;

  const progressActive = isPlaying && !isHeld && !reducedMotion && filtered.length > 1 && activeIdx === null;

  return (
    <div className="flex flex-col gap-6">
      {currentSlide ? (
        <section
          aria-roledescription="carousel"
          aria-label={isHi ? 'रामगढ़ फ़ोटो स्लाइडशो' : 'Ramgarh photo slideshow'}
          aria-live={isPlaying && !isHeld ? 'off' : 'polite'}
          className="relative overflow-hidden border border-border-button-default bg-[#10261c] text-white shadow-xs"
          tabIndex={0}
          onKeyDown={onStageKeyDown}
          onMouseEnter={() => setIsHeld(true)}
          onMouseLeave={() => setIsHeld(false)}
          onFocus={() => setIsHeld(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setIsHeld(false);
          }}
          onPointerDown={handleSwipeDown}
          onPointerUp={handleSwipeUp}
          onPointerCancel={() => {
            swipeStartX.current = null;
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={currentSlide.src}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 size-full scale-110 object-cover opacity-45 blur-2xl"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#10261c]/55 via-[#10261c]/20 to-[#10261c]/90" />

          <div className="relative flex flex-col">
            <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-body-2-semibold text-white">
                  {isHi ? 'रामगढ़ की झलक' : 'Ramgarh in pictures'}
                </span>
                <span className="text-caption-1-regular text-white/70">
                  {isHi ? 'स्लाइड' : 'Slide'} {safeSlideIdx + 1} {isHi ? 'कुल' : 'of'} {filtered.length}: {photoTitle(currentSlide, isHi)}
                </span>
              </div>
              {filtered.length > 1 ? (
                <button
                  type="button"
                  onClick={() => setIsPlaying((v) => !v)}
                  aria-label={isPlaying ? (isHi ? 'स्लाइडशो रोकें' : 'Pause slideshow') : isHi ? 'स्लाइडशो चलाएँ' : 'Play slideshow'}
                  className="inline-flex cursor-pointer items-center gap-1.5 border border-white/25 bg-white/10 px-3 py-1.5 text-caption-1-semibold text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                >
                  {isPlaying ? <RiPauseFill className="size-3.5" aria-hidden="true" /> : <RiPlayFill className="size-3.5" aria-hidden="true" />}
                  <span>{isPlaying ? (isHi ? 'रोकें' : 'Pause') : isHi ? 'चलाएँ' : 'Play'}</span>
                </button>
              ) : null}
            </div>

            <div className="grid grid-cols-1 items-center gap-3 px-3 pb-4 sm:px-4 lg:grid-cols-[7.5rem_minmax(0,1fr)_7.5rem] xl:grid-cols-[9rem_minmax(0,1fr)_9rem]">
              {prevSlide ? (
                <button
                  type="button"
                  onClick={() => goSlide(safeSlideIdx - 1)}
                  className="relative hidden h-44 overflow-hidden border border-white/20 opacity-70 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring lg:block"
                  aria-label={`${isHi ? 'पिछली स्लाइड' : 'Previous slide'}: ${photoTitle(prevSlide, isHi)}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={prevSlide.src} alt="" className="size-full object-cover" />
                </button>
              ) : (
                <span className="hidden lg:block" />
              )}

              <div className="relative min-h-[280px] overflow-hidden border border-white/15 bg-black/30 sm:min-h-[380px] lg:min-h-[460px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  key={currentSlide.id}
                  src={currentSlide.src}
                  alt={photoTitle(currentSlide, isHi)}
                  loading="eager"
                  fetchPriority="high"
                  draggable={false}
                  className={cx('absolute inset-0 size-full object-cover', reducedMotion ? '' : 'gallery-kenburns')}
                />
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />

                {filtered.length > 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => goSlide(safeSlideIdx - 1)}
                      aria-label={isHi ? 'पिछली स्लाइड' : 'Previous slide'}
                      className="absolute start-3 top-1/2 inline-flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center border border-white/30 bg-black/45 text-white outline-none backdrop-blur-xs transition-colors hover:bg-portal-active focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                    >
                      <RiArrowLeftSLine className="size-6" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => goSlide(safeSlideIdx + 1)}
                      aria-label={isHi ? 'अगली स्लाइड' : 'Next slide'}
                      className="absolute end-3 top-1/2 inline-flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center border border-white/30 bg-black/45 text-white outline-none backdrop-blur-xs transition-colors hover:bg-portal-active focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                    >
                      <RiArrowRightSLine className="size-6" aria-hidden="true" />
                    </button>
                  </>
                ) : null}

                <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5">
                  <div className="flex max-w-2xl flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="bg-portal-active px-2 py-0.5 text-caption-1-semibold text-white">
                        {labelFor(currentSlide.category)}
                      </span>
                      {currentSlide.blockName ? (
                        <span className="inline-flex items-center gap-1 bg-black/45 px-2 py-0.5 text-caption-1-semibold text-white">
                          <RiMapPinLine className="size-3.5" aria-hidden="true" />
                          {currentSlide.blockName}
                        </span>
                      ) : null}
                    </div>
                    <h2 className="font-display text-title-2-semibold text-white sm:text-title-1-semibold">
                      {photoTitle(currentSlide, isHi)}
                    </h2>
                    {photoCaption(currentSlide, isHi) ? (
                      <p className="line-clamp-2 text-body-2-regular text-white/85">{photoCaption(currentSlide, isHi)}</p>
                    ) : null}
                    <p className="text-caption-1-regular text-white/70">
                      {currentSlide.sourceCredit ?? (isHi ? 'रामगढ़ CSR प्रकोष्ठ' : 'Ramgarh CSR Cell')}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="primary" size="small" leadingIcon={RiFullscreenLine} onClick={() => setActiveIdx(safeSlideIdx)}>
                      {isHi ? 'बड़ा दृश्य' : 'Open photo'}
                    </Button>
                    {currentSlide.ctaHref ? (
                      <ButtonLink href={currentSlide.ctaHref} variant="secondary" size="small" trailingIcon={RiArrowRightUpLine}>
                        {isHi ? 'संबंधित अनुभाग' : 'Open section'}
                      </ButtonLink>
                    ) : null}
                  </div>
                </div>
              </div>

              {nextSlide ? (
                <button
                  type="button"
                  onClick={() => goSlide(safeSlideIdx + 1)}
                  className="relative hidden h-44 overflow-hidden border border-white/20 opacity-70 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring lg:block"
                  aria-label={`${isHi ? 'अगली स्लाइड' : 'Next slide'}: ${photoTitle(nextSlide, isHi)}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={nextSlide.src} alt="" className="size-full object-cover" />
                </button>
              ) : (
                <span className="hidden lg:block" />
              )}
            </div>

            {filtered.length > 1 ? (
              <div className="px-4 pb-4 sm:px-5">
                <div className="h-1 overflow-hidden bg-white/15">
                  <div
                    key={`${currentSlide.id}-${progressActive ? 'run' : 'hold'}`}
                    className={cx('h-full bg-portal-active', progressActive ? 'gallery-progress-fill' : '')}
                    style={{
                      ['--gallery-progress-ms' as string]: `${SLIDE_INTERVAL_MS}ms`,
                      width: progressActive ? undefined : `${((safeSlideIdx + 1) / filtered.length) * 100}%`,
                    }}
                  />
                </div>
                <div ref={filmRailRef} className="relative mt-3 flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {filtered.map((sl, idx) => (
                    <button
                      key={`rail-${sl.id}`}
                      type="button"
                      onClick={() => setSlideIdx(idx)}
                      aria-label={`${isHi ? 'स्लाइड' : 'Slide'} ${idx + 1}: ${photoTitle(sl, isHi)}`}
                      aria-current={idx === safeSlideIdx ? 'true' : undefined}
                      className={cx(
                        'relative h-16 w-24 shrink-0 cursor-pointer overflow-hidden border-2 transition-all sm:h-[4.5rem] sm:w-28',
                        idx === safeSlideIdx
                          ? 'border-portal-active opacity-100'
                          : 'border-transparent opacity-55 hover:opacity-100',
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={sl.src} alt="" className="size-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {categoryRails.length > 0 ? (
        <div className="flex flex-col gap-5">
          {categoryRails.map((group) => (
            <GalleryCategoryRail
              key={group.cat}
              title={labelFor(group.cat)}
              photos={group.photos}
              isHi={isHi}
              onOpen={openPhoto}
            />
          ))}
        </div>
      ) : null}

      <PortalPanel
        title={
          <span className="inline-flex items-center gap-2">
            <RiFilter3Line className="size-4.5 shrink-0" aria-hidden="true" />
            <span>{isHi ? 'गैलरी खोज एवं श्रेणी फ़िल्टर' : 'Search & Filter Photo Archive'}</span>
          </span>
        }
        subtitle={`${filtered.length} / ${items.length} ${isHi ? 'स्लाइड व फ़ोटो' : 'slides & photos'}`}
        action={
          hasFilters ? (
            <Button variant="secondary" size="xs" leadingIcon={RiRestartLine} onClick={resetFilters}>
              {isHi ? 'रीसेट' : 'Reset'}
            </Button>
          ) : null
        }
      >
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <SearchField
                label={isHi ? 'खोजें' : 'Search Gallery'}
                aria-label={isHi ? 'फ़ोटो शीर्षक या स्थान खोजें' : 'Search photo title, block or credit'}
                placeholder={isHi ? 'शीर्षक, विवरण या प्रखंड खोजें...' : 'Search title, caption, block or source...'}
                value={query}
                onChange={(v: string) => {
                  setQuery(v);
                  setSlideIdx(0);
                  setActiveIdx(null);
                }}
                onClear={() => {
                  setQuery('');
                  setSlideIdx(0);
                }}
              />
            </div>

            <Select
              label={isHi ? 'प्रखंड (Block)' : 'Block'}
              selectedKey={selectedBlock}
              onSelectionChange={(k: string | number | null) => {
                if (k === null) return;
                setSelectedBlock(String(k));
                setSlideIdx(0);
                setActiveIdx(null);
              }}
            >
              <SelectItem id="__all__">{isHi ? 'सभी प्रखंड' : 'All Blocks'}</SelectItem>
              {blocks.map((b) => (
                <SelectItem key={b} id={b}>
                  {b}
                </SelectItem>
              ))}
            </Select>

            <div className="flex items-end pb-1.5">
              <Checkbox
                isSelected={heroOnly}
                onChange={(v: boolean) => {
                  setHeroOnly(v);
                  setSlideIdx(0);
                  setActiveIdx(null);
                }}
              >
                {isHi ? 'केवल मुख्य बैनर स्लाइड' : 'Hero slider slides only'}
              </Checkbox>
            </div>
          </div>

          <div
            role="tablist"
            aria-label={isHi ? 'फ़ोटो श्रेणी फ़िल्टर' : 'Photo category filters'}
            className="flex flex-wrap gap-2 border-t border-separator-border pt-3"
          >
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              const count = cat === 'ALL' ? items.length : items.filter((i) => i.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSelectedCategory(cat);
                    setSlideIdx(0);
                    setActiveIdx(null);
                  }}
                  className={cx(
                    'cursor-pointer border px-3 py-1.5 text-caption-1-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
                    active
                      ? 'border-portal-active bg-portal-active text-portal-navy-foreground'
                      : 'border-border-button-default bg-background-secondary-default text-text-secondary hover:border-portal-active hover:text-text-primary',
                  )}
                >
                  {labelFor(cat)} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </PortalPanel>

      <PortalPanel
        tinted
        title={
          <span className="inline-flex items-center gap-2">
            <RiImageLine className="size-4.5 shrink-0" aria-hidden="true" />
            <span>{isHi ? 'रामगढ़ CSR फ़ोटो एवं स्लाइड संग्रह' : 'All Gallery Slides & Photos'}</span>
          </span>
        }
        subtitle={`${filtered.length} ${isHi ? 'फ़ोटो' : filtered.length === 1 ? 'photo' : 'photos'}`}
      >
        {filtered.length === 0 ? (
          <EmptyStateCard
            title={isHi ? 'चयनित फ़िल्टर से कोई फ़ोटो नहीं मिली' : 'No photos match the current filters'}
            description={isHi ? 'सभी फ़ोटो देखने के लिए फ़िल्टर रीसेट करें।' : 'Reset filters to view all published gallery photographs.'}
            action={
              <Button variant="primary" size="small" onClick={resetFilters}>
                {isHi ? 'फ़िल्टर रीसेट करें' : 'Reset filters'}
              </Button>
            }
          />
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {paged.items.map((item) => {
              const idx = filtered.findIndex((x) => x.id === item.id);
              const title = photoTitle(item, isHi);
              const caption = photoCaption(item, isHi);
              const isCurrentSlide = idx === safeSlideIdx;
              return (
                <li key={item.id}>
                  <article
                    className={cx(
                      'group flex h-full flex-col overflow-hidden border bg-background-primary-default shadow-2xs transition-colors hover:border-portal-active',
                      isCurrentSlide ? 'border-portal-active' : 'border-border-button-default',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSlideIdx(idx);
                        setActiveIdx(idx);
                      }}
                      className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden bg-background-secondary-default text-start outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                      aria-label={`${isHi ? 'बड़ा दृश्य देखें' : 'Preview image'}: ${title}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.src}
                        alt={title}
                        loading="lazy"
                        className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="pointer-events-none absolute start-2.5 top-2.5 border border-white/25 bg-portal-navy/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-portal-navy-foreground">
                        #{idx + 1}
                      </span>
                      <span className="pointer-events-none absolute end-2.5 bottom-2.5 inline-flex items-center gap-1 bg-portal-navy/90 px-2.5 py-1 text-[11px] font-semibold text-portal-navy-foreground opacity-0 transition-opacity group-hover:opacity-100">
                        <RiFullscreenLine className="size-3.5" aria-hidden="true" />
                        <span>{isHi ? 'बड़ा करें' : 'Zoom'}</span>
                      </span>
                    </button>

                    <div className="flex flex-1 flex-col gap-2 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <ToneChip tone="info" label={labelFor(item.category)} />
                        {item.blockName ? (
                          <span className="inline-flex items-center gap-1 text-caption-1-medium text-text-secondary">
                            <RiMapPinLine className="size-3.5 text-portal-active" aria-hidden="true" />
                            {item.blockName}
                          </span>
                        ) : null}
                      </div>

                      <h3 className="line-clamp-2 text-body-semibold text-text-primary">{title}</h3>
                      {caption ? <p className="line-clamp-2 flex-1 text-body-2-regular text-text-secondary">{caption}</p> : null}

                      <div className="mt-auto flex items-center justify-between gap-2 border-t border-separator-border pt-2.5 text-caption-1-regular text-text-tertiary">
                        <span className="truncate">{item.sourceCredit ?? (isHi ? 'रामगढ़ CSR प्रकोष्ठ' : 'Ramgarh CSR Cell')}</span>
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSlideIdx(idx)}
                            className="cursor-pointer font-semibold text-text-secondary hover:text-portal-active hover:underline"
                          >
                            {isHi ? 'स्लाइड में देखें' : 'Show in Slider'}
                          </button>
                          {item.ctaHref ? (
                            <Link
                              href={item.ctaHref}
                              className="inline-flex items-center gap-0.5 font-semibold text-portal-active hover:underline"
                            >
                              <span>{isHi ? 'खोलें' : 'Open'}</span>
                              <RiArrowRightUpLine className="size-3.5" aria-hidden="true" />
                            </Link>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
        {filtered.length > 0 ? (
          <ListPagination
            page={paged.page}
            totalPages={paged.totalPages}
            total={paged.total}
            pageSize={paged.pageSize}
            onChange={paged.setPage}
            isHi={isHi}
          />
        ) : null}
      </PortalPanel>

      <Modal isOpen={activeItem !== null} onOpenChange={(open: boolean) => !open && setActiveIdx(null)} size="xl" isDismissable>
        {activeItem ? (
          <>
            <ModalHeader
              title={`${(activeIdx ?? 0) + 1} / ${filtered.length} · ${photoTitle(activeItem, isHi)}`}
              description={[labelFor(activeItem.category), activeItem.blockName, activeItem.sourceCredit].filter(Boolean).join(' · ') || undefined}
            />
            <ModalBody>
              <div className="flex flex-col gap-3">
                <div className="relative overflow-hidden bg-[#10261c]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeItem.src}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 size-full scale-110 object-cover opacity-40 blur-2xl"
                  />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeItem.src}
                    alt={photoTitle(activeItem, isHi)}
                    className="relative mx-auto max-h-[62dvh] w-full object-contain"
                  />
                </div>
                {photoCaption(activeItem, isHi) ? (
                  <p className="text-body-2-regular text-text-secondary">{photoCaption(activeItem, isHi)}</p>
                ) : null}

                {filtered.length > 1 ? (
                  <div className="flex gap-2 overflow-x-auto border-t border-separator-border pt-2.5">
                    {filtered.map((thumb, idx) => (
                      <button
                        key={thumb.id}
                        type="button"
                        onClick={() => setActiveIdx(idx)}
                        aria-label={`Select photo ${idx + 1}: ${thumb.title}`}
                        className={cx(
                          'h-16 w-24 shrink-0 cursor-pointer overflow-hidden border-2 transition-opacity',
                          idx === activeIdx ? 'border-portal-active opacity-100' : 'border-transparent opacity-65 hover:opacity-100',
                        )}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={thumb.src} alt="" className="size-full object-cover" />
                      </button>
                    ))}
                  </div>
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
                    disabled={filtered.length <= 1}
                    onClick={() => setActiveIdx((i) => (i === null ? 0 : (i - 1 + filtered.length) % filtered.length))}
                  >
                    {isHi ? 'पिछला' : 'Previous'}
                  </Button>
                  <Button
                    variant="secondary"
                    size="small"
                    trailingIcon={RiArrowRightSLine}
                    disabled={filtered.length <= 1}
                    onClick={() => setActiveIdx((i) => (i === null ? 0 : (i + 1) % filtered.length))}
                  >
                    {isHi ? 'अगला' : 'Next'}
                  </Button>
                </div>
                <div className="flex items-center gap-2">
                  {activeItem.ctaHref ? (
                    <ButtonLink href={activeItem.ctaHref} variant="primary" size="small" trailingIcon={RiArrowRightUpLine}>
                      {isHi ? 'संबंधित अनुभाग' : 'Open section'}
                    </ButtonLink>
                  ) : null}
                  <Button variant="ghost" size="small" onClick={() => setActiveIdx(null)}>
                    {isHi ? 'बंद करें' : 'Close'}
                  </Button>
                </div>
              </div>
            </ModalFooter>
          </>
        ) : null}
      </Modal>
    </div>
  );
}

function GalleryCategoryRail({
  title,
  photos,
  isHi,
  onOpen,
}: {
  title: string;
  photos: PublicGalleryRecord[];
  isHi: boolean;
  onOpen: (id: string) => void;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const nudge = (dir: -1 | 1) => {
    scrollerRef.current?.scrollBy({left: dir * 300, behavior: 'smooth'});
  };

  return (
    <section aria-label={title} className="overflow-hidden border border-border-button-default bg-background-primary-default">
      <div className="flex items-center justify-between gap-3 bg-portal-navy px-4 py-2.5 text-portal-navy-foreground">
        <h2 className="truncate text-body-medium font-semibold">{title}</h2>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => nudge(-1)}
            aria-label={isHi ? 'पिछली फ़ोटो' : 'Previous photos'}
            className="inline-flex size-8 cursor-pointer items-center justify-center border border-white/25 bg-white/10 text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <RiArrowLeftSLine className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => nudge(1)}
            aria-label={isHi ? 'अगली फ़ोटो' : 'Next photos'}
            className="inline-flex size-8 cursor-pointer items-center justify-center border border-white/25 bg-white/10 text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <RiArrowRightSLine className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div
        ref={scrollerRef}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto p-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((photo) => {
          const titleText = photoTitle(photo, isHi);
          return (
            <button
              key={photo.id}
              type="button"
              onClick={() => onOpen(photo.id)}
              className="group relative h-44 w-[min(18rem,78vw)] shrink-0 snap-start overflow-hidden border border-border-button-default text-start outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring sm:h-52"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.src}
                alt={titleText}
                loading="lazy"
                className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 to-transparent" />
              <span className="absolute inset-x-3 bottom-3 line-clamp-2 text-body-2-semibold text-white">{titleText}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
