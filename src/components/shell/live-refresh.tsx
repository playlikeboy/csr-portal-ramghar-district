'use client';

import {useEffect, useRef} from 'react';
import {useRouter} from 'next/navigation';

/**
 * Refreshes the open page when someone else changes the data. It rests while the tab is in the background.
 * `stamp` belongs to the data on the page, so a change made before the first check is not missed.
 */
export function LiveRefresh({stamp: shown, everySeconds}: {stamp: string; everySeconds: number}) {
  const router = useRouter();
  const seen = useRef(shown);

  useEffect(() => {
    seen.current = shown;
  }, [shown]);

  useEffect(() => {
    let isStopped = false;
    const check = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const res = await fetch('/api/live', {cache: 'no-store'});
        if (!res.ok || isStopped) return;
        const {stamp} = (await res.json()) as {stamp: string};
        if (seen.current === stamp) return;
        seen.current = stamp;
        router.refresh();
      } catch {
        // Offline for a moment: the next check tries again.
      }
    };
    void check();
    const timer = window.setInterval(() => void check(), everySeconds * 1000);
    const onVisible = () => void check();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      isStopped = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [everySeconds, router]);

  return null;
}
