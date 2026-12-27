import type {MetadataRoute} from 'next';
import {isIndexingEnabled, siteUrl} from '@/lib/seo';

/** Private areas: workspaces, sign-in flows, the hidden pitch kit and the API. */
const PRIVATE = [
  '/api/',
  '/admin',
  '/dc',
  '/department',
  '/corporate',
  '/agency',
  '/account',
  '/notifications',
  '/workspace',
  '/login',
  '/register',
  '/mfa',
  '/forgot-password',
  '/reset-password',
  '/access-denied',
  '/refdjksvbhdvhvdbbfdvsb',
  '/offline',
];

/** Search and AI answer engines (fetch pages to cite them), and AI training crawlers (public demo info only). */
const SEARCH_BOTS = ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Applebot'];
const TRAINING_BOTS = ['GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'CCBot'];

export const revalidate = 3600;

export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();
  if (!isIndexingEnabled()) {
    return {rules: [{userAgent: '*', disallow: '/'}]};
  }
  return {
    rules: [
      {userAgent: '*', allow: '/', disallow: PRIVATE},
      {userAgent: SEARCH_BOTS, allow: '/', disallow: PRIVATE},
      {userAgent: TRAINING_BOTS, allow: '/', disallow: PRIVATE},
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
