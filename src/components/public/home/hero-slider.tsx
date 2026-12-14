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
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {fmt, useT} from '@/lib/i18n/client';
import {cx} from '@/utils/cx';
import type {GallerySlide} from './gallery-slides';

const INTERVAL_MS = 6000;

/**
 * Full-width accessible hero image slider inspired by the National CSR Portal banner,
 * built on BoardUI tokens with bilingual captions, slide CTAs, keyboard and swipe support.
 */
export function HeroSlider({slides: baseSlides}: {slides: readonly GallerySlide[]}) {
  const g = useT().explore.gallery;
  const slides = baseSlides.map((sl, i) => {
    const tx = g.slides[i];
    return tx ? {...sl, alt: tx.alt, place: tx.place, message: tx.message, cta: {...sl.cta, label: tx.cta}} : sl;
  });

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

  const go = useCallback((next: number) => setIndex(((next % count) + count) % count), [count]);

  useEffect(() => {
    if (!isPlaying || isHeld || count < 2) return;
    const t = window.setTimeout(() => go(index + 1), INTERVAL_MS);
    return () => window.clearTimeout(t);
  }, [index, isPlaying, isHeld, count, go]);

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

  const current = slides[index] ?? slides[0];
  const live = isPlaying && !isHeld ? 'off' : 'polite';

  return (
    <section
      className="flex flex-col gap-3"
      aria-roledescription="carousel"
      aria-label={g.regionLabel}
      onKeyDown={onKeyDown}
      onMouseEnter={() => setIsHeld(true)}
      onMouseLeave={() => setIsHeld(false)}
      onFocus={() => setIsHeld(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setIsHeld(false);
      }}
    >
      <div
        className="relative overflow-hidden rounded-3xl border border-border-button-default bg-background-secondary-default shadow-sm"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (startX.current = null)}
      >
        <div aria-live={live} className="relative aspect-[16/10] w-full sm:aspect-[21/9] lg:aspect-[2.45/1]">
          {slides.map((sl, i) => (
            <figure
              key={sl.src}
              role="group"
              aria-roledescription="slide"
              aria-label={fmt(g.slideOf, {n: i + 1, count, place: sl.place})}
              aria-hidden={i !== index}
              className={cx(
                'absolute inset-0 m-0',
                reducedMotion ? '' : 'transition-opacity duration-500',
                i === index ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- static webp assets; unoptimized build */}
              <img
                src={sl.src}
                width={sl.width}
                height={sl.height}
                alt={sl.alt}
                loading={i === 0 ? 'eager' : 'lazy'}
                fetchPriority={i === 0 ? 'high' : 'low'}
                decoding="async"
                draggable={false}
                className="h-full w-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/15"
              />
              <figcaption className="absolute inset-x-0 bottom-0 flex flex-col gap-2.5 p-4 text-white sm:flex-row sm:items-end sm:justify-between sm:p-7">
                <div className="flex max-w-2xl flex-col gap-1.5">
                  <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-black/50 px-3 py-1 text-caption-1-semibold tracking-wide text-white backdrop-blur-xs">
                    <RiMapPin2Line className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>{sl.place}</span>
                  </span>
                  <p className="text-body-medium font-semibold text-white sm:text-title-3-semibold">{sl.message}</p>
                  <span className="text-caption-1-regular text-white/80">
                    {fmt(g.photoBy, {author: sl.author})} ·{' '}
                    <a
                      href={sl.licenseUrl}
                      target="_blank"
                      rel="noopener noreferrer license"
                      tabIndex={i === index ? 0 : -1}
                      className="underline underline-offset-2 hover:text-white"
                    >
                      {sl.license}
                    </a>{' '}
                    ·{' '}
                    <a
                      href={sl.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      tabIndex={i === index ? 0 : -1}
                      className="underline underline-offset-2 hover:text-white"
                    >
                      Wikimedia Commons
                    </a>
                  </span>
                </div>
                <div className="shrink-0">
                  <ButtonLink
                    href={sl.cta.href}
                    size="small"
                    variant="primary"
                    tabIndex={i === index ? 0 : -1}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <span>{sl.cta.label}</span>
                      <RiArrowRightLine className="size-4 shrink-0" aria-hidden="true" />
                    </span>
                  </ButtonLink>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>

        {/* Overlaid edge prev/next buttons */}
        <button
          type="button"
          aria-label={g.previous}
          onClick={() => go(index - 1)}
          className="absolute start-3 top-1/2 z-10 hidden -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/45 p-2 text-white backdrop-blur-xs transition-colors hover:bg-black/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring sm:inline-flex"
        >
          <RiArrowLeftSLine className="size-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label={g.next}
          onClick={() => go(index + 1)}
          className="absolute end-3 top-1/2 z-10 hidden -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/45 p-2 text-white backdrop-blur-xs transition-colors hover:bg-black/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring sm:inline-flex"
        >
          <RiArrowRightSLine className="size-5" aria-hidden="true" />
        </button>
      </div>

      {/* Slider control bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            size="small"
            variant="secondary"
            iconOnly
            aria-label={isPlaying ? g.pause : g.play}
            leadingIcon={isPlaying ? RiPauseFill : RiPlayFill}
            onClick={() => setIsPlaying((p) => !p)}
          />
          <Button
            size="small"
            variant="secondary"
            iconOnly
            aria-label={g.previous}
            leadingIcon={RiArrowLeftSLine}
            onClick={() => go(index - 1)}
          />
          <div className="flex items-center gap-1.5 px-1" role="group" aria-label={g.choose}>
            {slides.map((sl, i) => (
              <button
                key={sl.src}
                type="button"
                aria-label={fmt(g.show, {n: i + 1, place: sl.place})}
                aria-current={i === index ? 'true' : undefined}
                onClick={() => go(i)}
                className={cx(
                  'h-2 cursor-pointer rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
                  i === index ? 'w-6 bg-accent-600' : 'w-2 bg-border-button-default hover:bg-text-tertiary',
                )}
              />
            ))}
          </div>
          <Button
            size="small"
            variant="secondary"
            iconOnly
            aria-label={g.next}
            leadingIcon={RiArrowRightSLine}
            onClick={() => go(index + 1)}
          />
        </div>
        {current ? (
          <span className="text-caption-1-medium text-text-tertiary tabular-nums">
            {fmt(g.slideOf, {n: index + 1, count, place: current.place})}
          </span>
        ) : null}
      </div>
    </section>
  );
}
