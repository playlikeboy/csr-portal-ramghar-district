'use client';

import {useEffect, useRef, useState} from 'react';
import {usePathname, useSearchParams} from 'next/navigation';

/**
 * Slim top route-transition progress bar across public and workspace views.
 * Activates immediately on internal anchor clicks and completes cleanly when navigation settles.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const timerRef = useRef<number | null>(null);
  const hideRef = useRef<number | null>(null);

  const routeKey = `${pathname ?? ''}?${searchParams?.toString() ?? ''}`;
  const prevKeyRef = useRef(routeKey);

  useEffect(() => {
    if (prevKeyRef.current !== routeKey) {
      prevKeyRef.current = routeKey;
      if (timerRef.current) window.clearInterval(timerRef.current);
      setProgress(100);
      hideRef.current = window.setTimeout(() => {
        setVisible(false);
        setProgress(0);
      }, 220);
    }
  }, [routeKey]);

  useEffect(() => {
    const start = () => {
      if (hideRef.current) window.clearTimeout(hideRef.current);
      if (timerRef.current) window.clearInterval(timerRef.current);
      setVisible(true);
      setProgress(18);
      timerRef.current = window.setInterval(() => {
        setProgress((p) => (p >= 88 ? p : p + Math.max(2, (90 - p) * 0.14)));
      }, 120);
    };

    const onClick = (ev: MouseEvent) => {
      if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      const anchor = (ev.target as HTMLElement | null)?.closest('a');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
      if (anchor.target && anchor.target !== '_self') return;
      if (anchor.hasAttribute('download')) return;
      try {
        const dest = new URL(anchor.href, window.location.href);
        if (dest.origin !== window.location.origin) return;
        if (dest.pathname.startsWith('/api/')) return;
        if (dest.pathname === window.location.pathname && dest.search === window.location.search) return;
        start();
      } catch {
        // Ignore malformed URLs
      }
    };

    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('click', onClick, true);
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (hideRef.current) window.clearTimeout(hideRef.current);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[9999] h-[3px] bg-transparent"
    >
      <div
        className="h-full bg-gradient-to-r from-portal-active via-accent-400 to-portal-kpi-accent shadow-[0_0_8px_var(--color-portal-active)] transition-[width,opacity] duration-150 ease-out"
        style={{width: `${progress}%`, opacity: progress >= 100 ? 0 : 1}}
      />
    </div>
  );
}
