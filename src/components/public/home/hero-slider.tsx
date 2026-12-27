'use client';

import {useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent} from 'react';
import {
  RiArrowLeftSLine,
  RiArrowRightLine,
  RiArrowRightSLine,
  RiMapPin2Line,
  RiPauseFill,
  RiPlayFill,
} from '@remixicon/react';
import {ButtonLink} from '@/components/base/buttons/button';
import {BrandMark} from '@/components/shell/brand-mark';
import type {Locale} from '@/lib/i18n/config';
import {useLocale} from '@/lib/i18n/client';
import type {PublicGalleryRecord} from '@/server/services/portal-content';
import {cx} from '@/utils/cx';

const INTERVAL_MS = 5500;

/**
 * Full-bleed hero image slider modeled on csr.gov.in, driven by admin-managed gallery items.
 */
export function HeroSlider({
  slides,
  locale: propLocale,
}: {
  slides: PublicGalleryRecord[];
  locale: Locale;
}) {
  const ctxLocale = useLocale();
  const isHi = (ctxLocale || propLocale) === 'hi';
  const [index, setIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHeld, setIsHeld] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const startX = useRef<number | null>(null);
  const count = slides.length;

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

  const go = useCallback(
    (next: number) => {
      if (count === 0) return;
      setIndex(((next % count) + count) % count);
    },
    [count],
  );

  useEffect(() => {
    if (!isPlaying || isHeld || count < 2) return;
    const t = window.setTimeout(() => go(index + 1), INTERVAL_MS);
    return () => window.clearTimeout(t);
  }, [index, isPlaying, isHeld, count, go]);

  if (count === 0) {
    return (
      <section
        aria-label={isHi ? 'रामगढ़ CSR कनेक्ट' : 'Ramgarh CSR Connect'}
        className="relative w-full overflow-hidden border-b border-separator-border bg-portal-navy"
      >
        <div className="mx-auto flex min-h-[220px] w-full max-w-[1280px] flex-col items-start justify-center gap-3 px-4 py-10 text-white sm:min-h-[280px] sm:px-6">
          <BrandMark size={56} />
          <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-4xl">Ramgarh CSR Connect</h1>
          <p className="max-w-xl text-body-regular text-white/90">{isHi ? 'ज़िला CSR पोर्टल' : 'District CSR portal'}</p>
        </div>
      </section>
    );
  }

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(index + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(index - 1);
    }
  };

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') startX.current = e.clientX;
  };

  const onPointerUp = (e: PointerEvent<HTMLElement>) => {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
  };

  const live = isPlaying && !isHeld ? 'off' : 'polite';

  return (
    <section
      aria-roledescription="carousel"
      aria-label={isHi ? 'रामगढ़ ज़िला CSR मुख्य दृश्य' : 'Ramgarh district CSR highlights'}
      className="relative w-full overflow-hidden border-b border-separator-border bg-background-secondary-default"
      onKeyDown={onKeyDown}
      onMouseEnter={() => setIsHeld(true)}
      onMouseLeave={() => setIsHeld(false)}
      onFocus={() => setIsHeld(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setIsHeld(false);
      }}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (startX.current = null)}
    >
      <div aria-live={live} className="relative h-[320px] w-full sm:h-[420px] lg:h-[480px]">
        {slides.map((sl, i) => {
          const title = isHi ? sl.titleHi || sl.title : sl.title;
          const caption = isHi ? sl.captionHi || sl.caption : sl.caption;
          return (
            <figure
              key={sl.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${count}: ${title}`}
              aria-hidden={i !== index}
              className={cx(
                'absolute inset-0 m-0',
                reducedMotion ? '' : 'transition-opacity duration-500',
                i === index ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={sl.src}
                alt={title}
                loading={i === 0 ? 'eager' : 'lazy'}
                fetchPriority={i === 0 ? 'high' : 'low'}
                decoding="async"
                draggable={false}
                className="h-full w-full object-cover object-center transition-transform duration-[4500ms] ease-out group-hover:scale-[1.02]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/10"
              />
              <figcaption className="absolute inset-x-0 bottom-0 mx-auto flex w-full max-w-[1280px] flex-col gap-3 px-4 pb-10 text-white sm:flex-row sm:items-end sm:justify-between sm:px-6 sm:pb-12">
                <div className="flex max-w-2xl flex-col gap-1.5">
                  {sl.blockName ? (
                    <span className="inline-flex w-fit items-center gap-1 bg-portal-navy/85 px-3 py-0.5 text-caption-1-semibold text-white">
                      <RiMapPin2Line className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>{sl.blockName}</span>
                    </span>
                  ) : null}
                  {i === 0 ? (
                    <h1 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-4xl">{title}</h1>
                  ) : (
                    <h2 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-4xl">{title}</h2>
                  )}
                  {caption ? <p className="text-body-2-regular text-white/90 sm:text-body-regular">{caption}</p> : null}
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <ButtonLink
                    href={sl.ctaHref || '/projects'}
                    size="small"
                    variant="primary"
                    tabIndex={i === index ? 0 : -1}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <span>{isHi ? 'परियोजनाएँ देखें' : 'Explore Projects'}</span>
                      <RiArrowRightLine className="size-4 shrink-0" aria-hidden="true" />
                    </span>
                  </ButtonLink>
                  <ButtonLink
                    href="/gallery"
                    size="small"
                    variant="secondary"
                    tabIndex={i === index ? 0 : -1}
                  >
                    {isHi ? 'गैलरी' : 'Gallery'}
                  </ButtonLink>
                </div>
              </figcaption>
            </figure>
          );
        })}
      </div>

      {/* Edge arrows */}
      {count > 1 ? (
        <>
          <button
            type="button"
            aria-label={isHi ? 'पिछली स्लाइड' : 'Previous slide'}
            onClick={() => go(index - 1)}
            className="absolute start-3 top-1/2 z-10 -translate-y-1/2 cursor-pointer border border-white/25 bg-black/45 p-2 text-white backdrop-blur-xs transition-colors hover:bg-black/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <RiArrowLeftSLine className="size-6" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={isHi ? 'अगली स्लाइड' : 'Next slide'}
            onClick={() => go(index + 1)}
            className="absolute end-3 top-1/2 z-10 -translate-y-1/2 cursor-pointer border border-white/25 bg-black/45 p-2 text-white backdrop-blur-xs transition-colors hover:bg-black/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <RiArrowRightSLine className="size-6" aria-hidden="true" />
          </button>

          {/* Bottom indicator bar */}
          <div className="absolute inset-x-0 bottom-2.5 z-10 mx-auto flex w-full max-w-[1280px] items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={isPlaying ? (isHi ? 'स्लाइडशो रोकें' : 'Pause slideshow') : isHi ? 'स्लाइडशो चलाएँ' : 'Play slideshow'}
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex size-7 cursor-pointer items-center justify-center bg-black/50 text-white hover:bg-black/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              >
                {isPlaying ? <RiPauseFill className="size-3.5" aria-hidden="true" /> : <RiPlayFill className="size-3.5" aria-hidden="true" />}
              </button>
              <div className="flex items-center gap-1.5" role="group" aria-label={isHi ? 'स्लाइड चुनें' : 'Select slide'}>
                {slides.map((sl, i) => (
                  <button
                    key={sl.id}
                    type="button"
                    aria-label={`${i + 1} / ${count}`}
                    aria-current={i === index ? 'true' : undefined}
                    onClick={() => go(i)}
                    className={cx(
                      'h-2 cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
                      i === index ? 'w-6 bg-portal-active' : 'w-2 bg-white/60 hover:bg-white',
                    )}
                  />
                ))}
              </div>
            </div>
            {slides[index]?.sourceCredit ? (
              <span className="hidden text-caption-1-regular text-white/75 sm:inline">{slides[index].sourceCredit}</span>
            ) : null}
          </div>
        </>
      ) : null}
    </section>
  );
}
