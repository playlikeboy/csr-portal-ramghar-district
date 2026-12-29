/*
 * Ramgarh CSR Connect service worker.
 * - Precaches an offline page and the app icons.
 * - HTML page loads: network first; if the network fails, the precached /offline page.
 * - Static files (/_next/static, /gallery, /icons, /og): cache first (they are content-hashed or rarely change).
 * - NEVER caches /api, auth, any signed-in workspace, or any non-GET request. Those always go to the network.
 * Bump VERSION to drop old caches on the next visit.
 */
const VERSION = 'v4';
const PRECACHE = `rcc-precache-${VERSION}`;
const STATIC = `rcc-static-${VERSION}`;
const KEEP = [PRECACHE, STATIC];
const OFFLINE_URL = '/offline';
const PRECACHE_URLS = [OFFLINE_URL, '/manifest.webmanifest', '/logo.png', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png', '/favicon.ico'];

/** Never served from or stored in a cache. */
const PRIVATE_PREFIXES = [
  '/api/',
  '/admin',
  '/dc',
  '/mfa',
  '/department',
  '/corporate',
  '/agency',
  '/account',
  '/notifications',
  '/workspace',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/access-denied',
  '/refdjksvbhdvhvdbbfdvsb',
];
const STATIC_PREFIXES = ['/_next/static/', '/gallery/', '/icons/', '/illustrations/', '/og/', '/logo.png'];

const isPrivate = (path) => PRIVATE_PREFIXES.some((p) => path === p || path.startsWith(p.endsWith('/') ? p : `${p}/`) || path.startsWith(`${p}?`));

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(PRECACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS.map((u) => new Request(u, {cache: 'reload', credentials: 'omit'}))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('rcc-') && !KEEP.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

/**
 * Pages are not stored: every page here is rendered per request (language cookie, signed-in header) and sent with
 * `no-store`, so a cached copy could show someone else's state. Offline, the visitor gets the precached /offline page.
 */
async function networkFirstPage(request) {
  try {
    return await fetch(request);
  } catch {
    const offline = await caches.match(OFFLINE_URL, {cacheName: PRECACHE});
    return offline || Response.error();
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok && response.type === 'basic') {
    const copy = response.clone();
    caches.open(STATIC).then((c) => c.put(request, copy));
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const {request} = event;
  if (request.method !== 'GET') return; // POSTs, server actions: network only
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // map tiles, external links
  const path = url.pathname;
  if (path.startsWith('/api/') || isPrivate(path)) return; // auth, API, workspaces: network only
  // React Server Component / prefetch requests are not full pages: leave them to the network.
  if (request.headers.get('RSC') || url.searchParams.has('_rsc')) return;

  if (STATIC_PREFIXES.some((p) => path.startsWith(p))) {
    event.respondWith(cacheFirst(request));
    return;
  }
  if (request.mode === 'navigate') {
    event.respondWith(networkFirstPage(request));
  }
});
