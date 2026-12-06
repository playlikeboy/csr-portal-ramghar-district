'use client';

import {useEffect} from 'react';

/** Registers /sw.js (offline page + static asset cache). Production only, so `next dev` never serves stale code. */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    const register = () => {
      navigator.serviceWorker.register('/sw.js', {scope: '/'}).catch(() => {
        // Not fatal: the site works without a service worker.
      });
    };
    if (document.readyState === 'complete') register();
    else {
      window.addEventListener('load', register, {once: true});
      return () => window.removeEventListener('load', register);
    }
  }, []);
  return null;
}
