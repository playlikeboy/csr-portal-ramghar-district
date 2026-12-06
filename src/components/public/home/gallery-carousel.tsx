'use client';

import {useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent} from 'react';
import {IconButton} from '@astryxdesign/core/IconButton';
import {Icon} from '@astryxdesign/core/Icon';
import {Button} from '@astryxdesign/core/Button';
import {ChevronLeftIcon, ChevronRightIcon, PauseIcon, PlayIcon} from '@heroicons/react/24/solid';
import type {GallerySlide} from './gallery-slides';
import {fmt, useT} from '@/lib/i18n/client';

const INTERVAL_MS = 6500;

/**
 * Accessible photo slideshow (WAI-ARIA carousel pattern).
 * - Auto-advances, but starts paused when the user prefers reduced motion.
 * - Pauses while hovered or focused, and has a visible pause / play button.
 * - Arrow keys, prev / next buttons, dots and touch swipe all change the slide.
 */
export function GalleryCarousel({slides: baseSlides}: {slides: GallerySlide[]}) {
  const g = useT().explore.gallery;
  // Slide text comes from the dictionary (same order as GALLERY_SLIDES); files, credits and links stay as defined.
  const slides = baseSlides.map((sl, i) => {
    const tx = g.slides[i];
    return tx ? {...sl, alt: tx.alt, place: tx.place, message: tx.message, cta: {...sl.cta, label: tx.cta}} : sl;
  });
  const [index, setIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHeld, setIsHeld] = useState(false); // hover or keyboard focus inside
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
      className="gallery"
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
      <div className="gallery-viewport" onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => (startX.current = null)}>
        <div className="gallery-track" aria-live={live} data-reduced={reducedMotion ? 'true' : undefined}>
          {slides.map((sl, i) => (
            <figure
              key={sl.src}
              className="gallery-slide"
              role="group"
              aria-roledescription="slide"
              aria-label={fmt(g.slideOf, {n: i + 1, count, place: sl.place})}
              aria-hidden={i !== index}
              data-active={i === index ? 'true' : undefined}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- static files; images are unoptimized in this build */}
              <img src={sl.src} width={sl.width} height={sl.height} alt={sl.alt} loading={i === 0 ? 'eager' : 'lazy'} fetchPriority={i === 0 ? 'high' : 'low'} decoding="async" draggable={false} />
              <figcaption className="gallery-caption">
                <span className="gallery-place">{sl.place}</span>
                <span className="gallery-message">{sl.message}</span>
                <span className="gallery-credit">
                  {fmt(g.photoBy, {author: sl.author})} ·{' '}
                  <a href={sl.licenseUrl} target="_blank" rel="noopener noreferrer license" tabIndex={i === index ? 0 : -1}>
                    {sl.license}
                  </a>{' '}
                  ·{' '}
                  <a href={sl.sourceUrl} target="_blank" rel="noopener noreferrer" tabIndex={i === index ? 0 : -1}>
                    Wikimedia Commons
                  </a>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>

      <div className="gallery-controls">
        <IconButton label={isPlaying ? g.pause : g.play} icon={<Icon icon={isPlaying ? PauseIcon : PlayIcon} />} size="sm" onClick={() => setIsPlaying((p) => !p)} />
        <IconButton label={g.previous} icon={<Icon icon={ChevronLeftIcon} />} size="sm" onClick={() => go(index - 1)} />
        <div className="gallery-dots" role="group" aria-label={g.choose}>
          {slides.map((sl, i) => (
            <button key={sl.src} type="button" className="gallery-dot" aria-label={fmt(g.show, {n: i + 1, place: sl.place})} aria-current={i === index ? 'true' : undefined} onClick={() => go(i)} />
          ))}
        </div>
        <IconButton label={g.next} icon={<Icon icon={ChevronRightIcon} />} size="sm" onClick={() => go(index + 1)} />
        <span className="gallery-spacer" />
        <Button label={s.cta.label} href={s.cta.href} size="sm" variant="primary" />
      </div>
    </section>
  );
}
