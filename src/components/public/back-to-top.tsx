'use client';

import {useEffect, useRef, useState} from 'react';
import {RiArrowUpLine} from '@remixicon/react';
import {useLocale} from '@/lib/i18n/client';
import {cx} from '@/utils/cx';

/** Appears after about one screen of scrolling. An observer on a marker is used, so scrolling itself runs no code. */
export function BackToTop() {
  const isHi = useLocale() === 'hi';
  const label = isHi ? 'ऊपर जाएँ' : 'Back to top';
  const markerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const marker = markerRef.current;
    if (!marker) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setIsVisible(!entry.isIntersecting && entry.boundingClientRect.bottom <= 0);
    });
    observer.observe(marker);
    return () => observer.disconnect();
  }, []);

  const scrollToTop = () => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth'});
    document.getElementById('main-content')?.focus({preventScroll: true});
  };

  return (
    <>
      <div ref={markerRef} aria-hidden="true" className="pointer-events-none absolute start-0 top-0 h-dvh w-px" />
      {/* Start side: the install banner and toasts use the end corner. */}
      <button
        type="button"
        onClick={scrollToTop}
        aria-label={label}
        title={label}
        className={cx(
          'fixed start-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 inline-flex size-11 cursor-pointer items-center justify-center border border-white/20 bg-portal-navy text-portal-navy-foreground shadow-lg transition-[opacity,transform,visibility] duration-200 outline-none hover:bg-portal-navy-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring motion-reduce:transition-none',
          isVisible ? 'visible translate-y-0 opacity-100' : 'invisible translate-y-2 opacity-0',
        )}
      >
        <RiArrowUpLine className="size-5" aria-hidden />
      </button>
    </>
  );
}
