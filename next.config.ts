import type {NextConfig} from 'next';
import {initOpenNextCloudflareForDev} from '@opennextjs/cloudflare';

const securityHeaders = [
  {key: 'X-Frame-Options', value: 'DENY'},
  {key: 'X-Content-Type-Options', value: 'nosniff'},
  {key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin'},
  {key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()'},
  {key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains'},
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://*.tile.openstreetmap.org https://ramgarh.tokrie.in",
      "font-src 'self' data:",
      "connect-src 'self'",
      "worker-src 'self'",
      "manifest-src 'self'",
      "frame-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; '),
  },
];

const newsMediaHeaders = [
  {key: 'X-Frame-Options', value: 'SAMEORIGIN'},
  {key: 'X-Content-Type-Options', value: 'nosniff'},
  {key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin'},
  {key: 'Content-Security-Policy', value: "default-src 'self'; frame-ancestors 'self'"},
];

// BUILD_TARGET=node builds a self-contained Node.js server (.next/standalone) for self-hosting (Dockerfile,
// docs/handover/SELF-HOSTING.md). The Cloudflare build (npm run cf:build) leaves it unset.
const isNodeBuild = process.env.BUILD_TARGET === 'node';

const nextConfig: NextConfig = {
  ...(isNodeBuild ? {output: 'standalone' as const} : {}),
  poweredByHeader: false,
  images: {unoptimized: true, formats: ['image/avif', 'image/webp']},
  experimental: {
    optimizePackageImports: ['@remixicon/react', 'lucide-react'],
    staleTimes: {dynamic: 30, static: 180},
    useTypeScriptCli: false,
  },
  serverExternalPackages: ['ws'],
  async redirects() {
    // The page kept its old address in bookmarks; the query (?add=1, ?edit=…) is carried over.
    return [{source: '/dc/legacy', destination: '/dc/projects', permanent: false}];
  },
  async headers() {
    // On Cloudflare, files in public/ are served by Workers Assets and use public/_headers instead; keep both in step.
    const longCache = [{key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=86400'}];
    // Always re-checked, so a change made by the district office shows on the next load. The data itself is cached on the server.
    const publicPageCache = [{key: 'Cache-Control', value: 'private, no-cache, max-age=0, must-revalidate'}];
    return [
      {source: '/:path*', headers: securityHeaders},
      {source: '/api/news/:id', headers: newsMediaHeaders},
      {source: '/', headers: publicPageCache},
      {source: '/success-stories', headers: publicPageCache},
      {source: '/awards', headers: publicPageCache},
      {source: '/news', headers: publicPageCache},
      {source: '/gallery', headers: publicPageCache},
      {source: '/partners', headers: publicPageCache},
      {source: '/projects', headers: publicPageCache},
      {source: '/impact', headers: publicPageCache},
      {source: '/map', headers: publicPageCache},
      {source: '/sitemap', headers: publicPageCache},
      {source: '/contact', headers: publicPageCache},
      {source: '/gallery/:path+', headers: longCache},
      {source: '/icons/:path+', headers: longCache},
      {source: '/illustrations/:path+', headers: longCache},
      {source: '/og/:path+', headers: longCache},
      // Built from the database on each request; let browsers and crawlers reuse them for an hour.
      {source: '/sitemap.xml', headers: [{key: 'Cache-Control', value: 'public, max-age=3600, s-maxage=3600'}]},
      {source: '/robots.txt', headers: [{key: 'Cache-Control', value: 'public, max-age=3600, s-maxage=3600'}]},
      // The service worker must always be re-checked so updates reach visitors quickly.
      {
        source: '/sw.js',
        headers: [
          {key: 'Cache-Control', value: 'no-cache, max-age=0, must-revalidate'},
          {key: 'Service-Worker-Allowed', value: '/'},
          {key: 'Content-Type', value: 'application/javascript; charset=utf-8'},
        ],
      },
    ];
  },
};

export default nextConfig;

// Gives `next dev` access to Cloudflare bindings (R2) through Wrangler's local emulation.
// Skipped for self-hosted Node.js builds, which use STORAGE_DRIVER=local instead of R2.
if (!isNodeBuild && process.env.NODE_ENV === 'development') initOpenNextCloudflareForDev();
