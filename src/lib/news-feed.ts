import type {Locale} from '@/lib/i18n/config';
import type {PublicNewsRecord} from '@/server/services/portal-content';

const FEED_LIMIT = 50;
const CHANNEL = {
  en: {title: 'Ramgarh CSR Connect: News & Updates', description: 'Circulars, notices and CSR updates from Ramgarh district.', language: 'en-IN'},
  hi: {title: 'रामगढ़ CSR कनेक्ट: समाचार एवं अपडेट', description: 'रामगढ़ ज़िले के परिपत्र, सूचनाएँ और CSR अपडेट।', language: 'hi-IN'},
} as const;

/** Characters XML 1.0 does not allow, which would make feed readers reject the whole file. */
const NOT_XML = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g;
const ENTITIES: Record<string, string> = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'};

const escapeXml = (text: string): string => text.replace(NOT_XML, '').replace(/[&<>"']/g, (c) => ENTITIES[c]);

function rssDate(value: string): string | null {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toUTCString();
}

function feedItem(item: PublicNewsRecord, locale: Locale, toUrl: (path: string) => string): string {
  const isHi = locale === 'hi';
  const link = escapeXml(toUrl(isHi ? `/news/${item.id}?lang=hi` : `/news/${item.id}`));
  const published = rssDate(item.publishedDate);
  return [
    '<item>',
    `<title>${escapeXml((isHi && item.titleHi) || item.title)}</title>`,
    `<link>${link}</link>`,
    `<guid isPermaLink="false">${escapeXml(item.id)}</guid>`,
    `<description>${escapeXml((isHi && item.summaryHi) || item.summary)}</description>`,
    `<category>${escapeXml(item.category)}</category>`,
    published ? `<pubDate>${published}</pubDate>` : '',
    '</item>',
  ].join('');
}

/** RSS 2.0 text for the news page, newest first (pinned items do not jump the queue in a feed). */
export function buildNewsFeed(items: PublicNewsRecord[], locale: Locale, toUrl: (path: string) => string): string {
  const channel = CHANNEL[locale];
  const newest = [...items].sort((a, b) => b.publishedDate.localeCompare(a.publishedDate)).slice(0, FEED_LIMIT);
  const self = toUrl(locale === 'hi' ? '/news/feed.xml?lang=hi' : '/news/feed.xml');
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>',
    `<title>${escapeXml(channel.title)}</title>`,
    `<link>${escapeXml(toUrl('/news'))}</link>`,
    `<description>${escapeXml(channel.description)}</description>`,
    `<language>${channel.language}</language>`,
    `<atom:link href="${escapeXml(self)}" rel="self" type="application/rss+xml"/>`,
    ...newest.map((item) => feedItem(item, locale, toUrl)),
    '</channel></rss>',
  ].join('\n');
}
