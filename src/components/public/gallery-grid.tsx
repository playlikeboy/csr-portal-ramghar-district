'use client';

import {useEffect, useMemo, useState} from 'react';
import Link from 'next/link';
import {
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiArrowRightUpLine,
  RiFilter3Line,
  RiFullscreenLine,
  RiImageLine,
  RiMapPinLine,
  RiRestartLine,
} from '@remixicon/react';
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {Checkbox} from '@/components/base/checkbox/checkbox';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {SearchField} from '@/components/base/search-field/search-field';
import {Select, SelectItem} from '@/components/base/select/select';
import {EmptyStateCard, PortalPanel, ToneChip} from '@/components/ui/common';
import type {Locale} from '@/lib/i18n/config';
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

export function GalleryGrid({items, locale}: {items: PublicGalleryRecord[]; locale: Locale}) {
  const isHi = locale === 'hi';
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedBlock, setSelectedBlock] = useState<string>('__all__');
  const [query, setQuery] = useState('');
  const [heroOnly, setHeroOnly] = useState(false);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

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

  const activeItem = activeIdx !== null ? filtered[activeIdx] ?? null : null;
  const featuredItem = filtered[0] ?? null;

  useEffect(() => {
    if (activeIdx === null || filtered.length <= 1) return;
    const onKey = (e: KeyboardEvent) => {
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
    setActiveIdx(null);
  };

  if (items.length === 0) {
    return (
      <EmptyStateCard
        title={isHi ? 'गैलरी में कोई फ़ोटो उपलब्ध नहीं है' : 'No gallery photos published yet'}
        description={
          isHi
            ? 'प्रशासन द्वारा अपलोड की गई फ़ोटो यहाँ दिखाई देंगी।'
            : 'Photos published by the portal administrator will appear here.'
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Filter Toolbar Panel */}
      <PortalPanel
        title={
          <span className="inline-flex items-center gap-2">
            <RiFilter3Line className="size-4.5 shrink-0" aria-hidden="true" />
            <span>{isHi ? 'गैलरी खोज एवं श्रेणी फ़िल्टर' : 'Search & Filter Photo Archive'}</span>
          </span>
        }
        subtitle={`${filtered.length} / ${items.length} ${isHi ? 'फ़ोटो' : 'photos'}`}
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
                  setActiveIdx(null);
                }}
                onClear={() => setQuery('')}
                shape="rounded"
              />
            </div>

            <Select
              label={isHi ? 'प्रखंड (Block)' : 'Block'}
              selectedKey={selectedBlock}
              onSelectionChange={(k: string | number | null) => {
                if (k === null) return;
                setSelectedBlock(String(k));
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
                  setActiveIdx(null);
                }}
              >
                {isHi ? 'केवल मुख्य बैनर फ़ोटो' : 'Hero highlights only'}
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

      {/* Featured Highlight Split Banner when there are results */}
      {featuredItem ? (
        <div className="grid grid-cols-1 overflow-hidden border border-border-button-default bg-background-primary-default shadow-xs lg:grid-cols-12">
          <button
            type="button"
            onClick={() => setActiveIdx(0)}
            aria-label={`${isHi ? 'फ़ोटो बड़ा करें' : 'Inspect featured photo'}: ${isHi && featuredItem.titleHi ? featuredItem.titleHi : featuredItem.title}`}
            className="group relative aspect-[16/10] w-full cursor-pointer overflow-hidden bg-background-secondary-default lg:col-span-7 lg:aspect-auto lg:min-h-[320px]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={featuredItem.src}
              alt={isHi && featuredItem.titleHi ? featuredItem.titleHi : featuredItem.title}
              className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <span className="pointer-events-none absolute end-3 bottom-3 inline-flex items-center gap-1.5 bg-portal-navy/90 px-3 py-1.5 text-caption-1-semibold text-portal-navy-foreground">
              <RiFullscreenLine className="size-3.5" aria-hidden="true" />
              <span>{isHi ? 'लाइटबॉक्स खोलें' : 'Open Lightbox'}</span>
            </span>
          </button>

          <div className="flex flex-col justify-between gap-4 border-t border-separator-border p-5 sm:p-6 lg:col-span-5 lg:border-s lg:border-t-0">
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <ToneChip tone="info" label={labelFor(featuredItem.category)} />
                {featuredItem.showInHero ? <ToneChip tone="accent" label={isHi ? 'मुख्य झलकी' : 'Featured'} /> : null}
                {featuredItem.isDemo ? <ToneChip tone="warning" label="DEMO" /> : null}
              </div>

              <h2 className="text-title-2-semibold text-text-primary">
                {isHi && featuredItem.titleHi ? featuredItem.titleHi : featuredItem.title}
              </h2>

              {(isHi && featuredItem.captionHi ? featuredItem.captionHi : featuredItem.caption) ? (
                <p className="text-body-regular text-text-secondary">
                  {isHi && featuredItem.captionHi ? featuredItem.captionHi : featuredItem.caption}
                </p>
              ) : null}

              <dl className="grid grid-cols-2 gap-3 border-y border-separator-border py-3 text-caption-1-regular">
                <div>
                  <dt className="text-text-tertiary">{isHi ? 'प्रखंड / क्षेत्र' : 'Block / Jurisdiction'}</dt>
                  <dd className="font-semibold text-text-primary">{featuredItem.blockName ?? (isHi ? 'रामगढ़ ज़िला' : 'Ramgarh District')}</dd>
                </div>
                <div>
                  <dt className="text-text-tertiary">{isHi ? 'स्रोत / श्रेय' : 'Source / Credit'}</dt>
                  <dd className="truncate font-semibold text-text-primary">{featuredItem.sourceCredit ?? 'Ramgarh CSR Cell'}</dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" size="small" leadingIcon={RiFullscreenLine} onClick={() => setActiveIdx(0)}>
                {isHi ? 'पूर्ण दृश्य देखें' : 'Inspect Fullscreen'}
              </Button>
              {featuredItem.ctaHref ? (
                <ButtonLink href={featuredItem.ctaHref} variant="secondary" size="small" trailingIcon={RiArrowRightUpLine}>
                  {isHi ? 'परियोजनाएँ देखें' : 'Explore Section'}
                </ButtonLink>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {/* Main Photo Archive Grid */}
      <PortalPanel
        tinted
        title={
          <span className="inline-flex items-center gap-2">
            <RiImageLine className="size-4.5 shrink-0" aria-hidden="true" />
            <span>{isHi ? 'रामगढ़ CSR फ़ोटो संग्रह' : 'Ramgarh CSR Photo Archive'}</span>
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
            {filtered.map((item, idx) => {
              const title = isHi && item.titleHi ? item.titleHi : item.title;
              const caption = isHi && item.captionHi ? item.captionHi : item.caption;
              return (
                <li key={item.id}>
                  <article className="group flex h-full flex-col overflow-hidden border border-border-button-default bg-background-primary-default shadow-2xs transition-colors hover:border-portal-active">
                    <button
                      type="button"
                      onClick={() => setActiveIdx(idx)}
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
                      <span className="pointer-events-none absolute end-2.5 bottom-2.5 inline-flex items-center gap-1 bg-portal-navy/90 px-2.5 py-1 text-[11px] font-semibold text-portal-navy-foreground opacity-0 transition-opacity group-hover:opacity-100">
                        <RiFullscreenLine className="size-3.5" aria-hidden="true" />
                        <span>{isHi ? 'बड़ा करें' : 'Zoom'}</span>
                      </span>
                      {item.isDemo ? (
                        <span className="pointer-events-none absolute start-2.5 top-2.5 bg-portal-navy/90 px-2 py-0.5 text-[11px] font-semibold tracking-wider text-portal-navy-foreground uppercase">
                          DEMO
                        </span>
                      ) : null}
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

                      <h3 className="line-clamp-2 text-body-medium font-semibold text-text-primary">{title}</h3>
                      {caption ? <p className="line-clamp-2 flex-1 text-body-2-regular text-text-secondary">{caption}</p> : null}

                      <div className="mt-auto flex items-center justify-between gap-2 border-t border-separator-border pt-2.5 text-caption-1-regular text-text-tertiary">
                        <span className="truncate">{item.sourceCredit ?? (isHi ? 'रामगढ़ CSR प्रकोष्ठ' : 'Ramgarh CSR Cell')}</span>
                        {item.ctaHref ? (
                          <Link
                            href={item.ctaHref}
                            className="inline-flex shrink-0 items-center gap-1 font-semibold text-portal-active hover:underline"
                          >
                            <span>{isHi ? 'देखें' : 'Explore'}</span>
                            <RiArrowRightUpLine className="size-3.5" aria-hidden="true" />
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </PortalPanel>

      {/* Lightbox Modal with Thumbnail Strip & Keyboard Arrows */}
      <Modal isOpen={activeItem !== null} onOpenChange={(open: boolean) => !open && setActiveIdx(null)} size="xl" isDismissable>
        {activeItem ? (
          <>
            <ModalHeader
              title={`${(activeIdx ?? 0) + 1} / ${filtered.length} · ${isHi && activeItem.titleHi ? activeItem.titleHi : activeItem.title}`}
              description={
                [labelFor(activeItem.category), activeItem.blockName, activeItem.sourceCredit].filter(Boolean).join(' · ') || undefined
              }
            />
            <ModalBody>
              <div className="flex flex-col gap-3">
                <div className="overflow-hidden border border-border-button-default bg-background-secondary-default">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeItem.src}
                    alt={isHi && activeItem.titleHi ? activeItem.titleHi : activeItem.title}
                    className="max-h-[55dvh] w-full object-contain"
                  />
                </div>
                {(isHi && activeItem.captionHi ? activeItem.captionHi : activeItem.caption) ? (
                  <p className="text-body-2-regular text-text-secondary">
                    {isHi && activeItem.captionHi ? activeItem.captionHi : activeItem.caption}
                  </p>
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
                          'h-14 w-22 shrink-0 cursor-pointer overflow-hidden border-2 transition-opacity',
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
