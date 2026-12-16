'use client';

import {useMemo, useState} from 'react';
import Link from 'next/link';
import {
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiArrowRightUpLine,
  RiImageLine,
  RiMapPinLine,
  RiZoomInLine,
} from '@remixicon/react';
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {EmptyStateCard, ToneChip} from '@/components/ui/common';
import type {Locale} from '@/lib/i18n/config';
import type {PublicGalleryRecord} from '@/server/services/portal-content';
import {cx} from '@/utils/cx';

const CATEGORY_LABELS: Record<string, {en: string; hi: string}> = {
  ALL: {en: 'All Photos', hi: 'सभी फ़ोटो'},
  HERO: {en: 'Hero Highlights', hi: 'मुख्य झलकियाँ'},
  DISTRICT: {en: 'District & Heritage', hi: 'ज़िला एवं धरोहर'},
  EDUCATION: {en: 'Education', hi: 'शिक्षा'},
  HEALTH: {en: 'Health', hi: 'स्वास्थ्य'},
  WATER: {en: 'Water & Sanitation', hi: 'जल एवं स्वच्छता'},
  LIVELIHOOD: {en: 'Livelihood', hi: 'आजीविका'},
  INFRASTRUCTURE: {en: 'Infrastructure', hi: 'बुनियादी ढाँचा'},
};

export function GalleryGrid({items, locale}: {items: PublicGalleryRecord[]; locale: Locale}) {
  const isHi = locale === 'hi';
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const categories = useMemo(() => {
    const present = Array.from(new Set(items.map((i) => i.category)));
    return ['ALL', ...present];
  }, [items]);

  const filtered = useMemo(
    () => (selectedCategory === 'ALL' ? items : items.filter((i) => i.category === selectedCategory)),
    [items, selectedCategory],
  );

  const activeItem = activeIdx !== null ? filtered[activeIdx] ?? null : null;

  const labelFor = (cat: string) => {
    const entry = CATEGORY_LABELS[cat];
    return entry ? (isHi ? entry.hi : entry.en) : cat;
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
    <div className="flex flex-col gap-5">
      <div role="tablist" aria-label={isHi ? 'फ़ोटो श्रेणी फ़िल्टर' : 'Photo category filters'} className="flex flex-wrap gap-2">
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
                'rounded-full border px-3.5 py-1.5 text-caption-1-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
                active
                  ? 'border-portal-active bg-portal-active text-portal-navy-foreground'
                  : 'border-border-button-default bg-background-primary-default text-text-secondary hover:bg-background-secondary-default',
              )}
            >
              {labelFor(cat)} ({count})
            </button>
          );
        })}
      </div>

      <div className="overflow-hidden rounded-2xl border border-border-button-default bg-portal-surface-tint">
        <div className="flex items-center justify-between gap-2 bg-portal-panel-header px-5 py-3 text-portal-panel-header-text">
          <div className="flex items-center gap-2">
            <RiImageLine className="size-4.5 shrink-0" aria-hidden="true" />
            <h2 className="text-body-medium font-semibold">
              {isHi ? 'रामगढ़ CSR फ़ोटो संग्रह' : 'Ramgarh CSR Photo Archive'}
            </h2>
          </div>
          <span className="text-caption-1-medium opacity-90">
            {filtered.length} {isHi ? 'फ़ोटो' : filtered.length === 1 ? 'photo' : 'photos'}
          </span>
        </div>

        <ul className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
          {filtered.map((item, idx) => {
            const title = isHi && item.titleHi ? item.titleHi : item.title;
            const caption = isHi && item.captionHi ? item.captionHi : item.caption;
            return (
              <li key={item.id}>
                <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border-button-default bg-background-primary-default shadow-2xs transition-colors hover:border-portal-active">
                  <button
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className="relative aspect-[16/10] w-full overflow-hidden bg-background-secondary-default text-start outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                    aria-label={`${isHi ? 'बड़ा दृश्य देखें' : 'Preview image'}: ${title}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.src}
                      alt={title}
                      loading="lazy"
                      className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="pointer-events-none absolute end-2.5 bottom-2.5 inline-flex size-8 items-center justify-center rounded-full bg-portal-navy/80 text-portal-navy-foreground opacity-0 transition-opacity group-hover:opacity-100">
                      <RiZoomInLine className="size-4" aria-hidden="true" />
                    </span>
                    {item.isDemo ? (
                      <span className="pointer-events-none absolute start-2.5 top-2.5 rounded-md bg-portal-navy/85 px-2 py-0.5 text-[11px] font-semibold tracking-wider text-portal-navy-foreground uppercase">
                        DEMO
                      </span>
                    ) : null}
                  </button>

                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <ToneChip tone="info" label={labelFor(item.category)} />
                      {item.blockName ? (
                        <span className="inline-flex items-center gap-1 text-caption-1-medium text-text-tertiary">
                          <RiMapPinLine className="size-3.5" aria-hidden="true" />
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
                          className="inline-flex shrink-0 items-center gap-1 font-medium text-portal-active hover:underline"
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
      </div>

      <Modal isOpen={activeItem !== null} onOpenChange={(open: boolean) => !open && setActiveIdx(null)} size="xl" isDismissable>
        {activeItem
          ? ({close}) => {
              const title = isHi && activeItem.titleHi ? activeItem.titleHi : activeItem.title;
              const caption = isHi && activeItem.captionHi ? activeItem.captionHi : activeItem.caption;
              return (
                <>
                  <ModalHeader
                    title={title}
                    description={
                      [labelFor(activeItem.category), activeItem.blockName, activeItem.sourceCredit].filter(Boolean).join(' · ') ||
                      undefined
                    }
                  />
                  <ModalBody>
                    <div className="flex flex-col gap-3">
                      <div className="overflow-hidden rounded-xl border border-border-button-default bg-background-secondary-default">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={activeItem.src} alt={title} className="max-h-[60dvh] w-full object-contain" />
                      </div>
                      {caption ? <p className="text-body-2-regular text-text-secondary">{caption}</p> : null}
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
                        <Button variant="ghost" size="small" onClick={close}>
                          {isHi ? 'बंद करें' : 'Close'}
                        </Button>
                      </div>
                    </div>
                  </ModalFooter>
                </>
              );
            }
          : null}
      </Modal>
    </div>
  );
}
