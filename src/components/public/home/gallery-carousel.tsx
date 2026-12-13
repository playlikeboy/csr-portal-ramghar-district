'use client';

import {useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent} from 'react';
import {RiArrowLeftSLine, RiArrowRightSLine, RiPauseFill, RiPlayFill} from '@remixicon/react';
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {fmt, useT} from '@/lib/i18n/client';
import {cx} from '@/utils/cx';
import type {GallerySlide} from './gallery-slides';

const INTERVAL_MS = 6500;

/**
 * Accessible photo slideshow (WAI-ARIA carousel pattern) built on BoardUI semantic tokens.
 */
export function GalleryCarousel({slides: baseSlides}: {slides: GallerySlide[]}) {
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

  const s = slides[index];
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
        className="relative overflow-hidden rounded-3xl border border-border-button-default bg-background-secondary-default"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (startX.current = null)}
      >
        <div aria-live={live} className="relative aspect-[16/9] w-full sm:aspect-[21/9]">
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
                i === index ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none',
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- static files; images are unoptimized in this build */}
              <img
                src={sl.src}
                width={sl.width}
                height={sl.height}
                alt={sl.alt}
                loading={i === 0 ? 'eager' : 'lazy'}
                fetchPriority={i === 0 ? 'high' : 'low'}
                decoding="async"
                draggable={false}
                className="h-full w-full object-cover"
              />
              <figcaption className="absolute inset-x-0 bottom-0 flex flex-col gap-1 bg-gradient-to-t from-black/80 via-black/45 to-transparent p-4 text-white sm:p-6">
                <span className="text-caption-1-semibold uppercase tracking-wide text-white/80">{sl.place}</span>
                <span className="max-w-2xl text-body-medium sm:text-headline-medium">{sl.message}</span>
                <span className="text-caption-1-regular text-white/75">
                  {fmt(g.photoBy, {author: sl.author})} ·{' '}
                  <a
                    href={sl.licenseUrl}
                    target="_blank"
                    rel="noopener noreferrer license"
                    tabIndex={i === index ? 0 : -1}
                    className="underline hover:text-white"
                  >
                    {sl.license}
                  </a>{' '}
                  ·{' '}
                  <a
                    href={sl.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    tabIndex={i === index ? 0 : -1}
                    className="underline hover:text-white"
                  >
                    Wikimedia Commons
                  </a>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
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
                'h-2 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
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
        <div className="ms-auto">
          <ButtonLink href={s.cta.href} size="small" variant="primary">
            {s.cta.label}
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
