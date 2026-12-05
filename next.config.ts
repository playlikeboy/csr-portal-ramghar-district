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
      "img-src 'self' data: blob: https://*.tile.openstreetmap.org",
      "font-src 'self' data:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; '),
  },
];

// BUILD_TARGET=node builds a self-contained Node.js server (.next/standalone) for self-hosting (Dockerfile,
// docs/handover/SELF-HOSTING.md). The Cloudflare build (npm run cf:build) leaves it unset.
const isNodeBuild = process.env.BUILD_TARGET === 'node';

const nextConfig: NextConfig = {
  ...(isNodeBuild ? {output: 'standalone' as const} : {}),
  poweredByHeader: false,
  images: {unoptimized: true},
  experimental: {optimizePackageImports: ['@astryxdesign/core', '@heroicons/react']},
  serverExternalPackages: ['ws'],
  async headers() {
    return [{source: '/:path*', headers: securityHeaders}];
  },
};

export default nextConfig;

// Gives `next dev` access to Cloudflare bindings (R2) through Wrangler's local emulation.
// Skipped for self-hosted Node.js builds, which use STORAGE_DRIVER=local instead of R2.
if (!isNodeBuild) initOpenNextCloudflareForDev();
