import {describe, expect, test} from 'vitest';
import {buildNewsFeed} from '@/lib/news-feed';
import type {PublicNewsRecord} from '@/server/services/portal-content';

const toUrl = (path: string) => `https://example.test${path}`;

const item = (over: Partial<PublicNewsRecord> = {}): PublicNewsRecord => ({
  id: 'n1', title: 'Camp <opens> & runs', titleHi: 'शिविर शुरू', category: 'NOTICE', summary: 'Free "check-ups"', summaryHi: null, body: null, bodyHi: null,
  publishedDate: '2026-12-01', referenceCode: null, linkUrl: null, photoSrc: null, attachmentSrc: null, attachmentFileName: null, attachmentMimeType: null,
  attachmentSizeBytes: null, isPinned: false, isDemo: false, ...over,
});

describe('buildNewsFeed', () => {
  test('escapes text so the file stays valid XML', () => {
    const feed = buildNewsFeed([item()], 'en', toUrl);
    expect(feed).toContain('<title>Camp &lt;opens&gt; &amp; runs</title>');
    expect(feed).toContain('Free &quot;check-ups&quot;');
  });

  test('drops control characters that XML does not allow', () => {
    expect(buildNewsFeed([item({title: 'A\u0000B\u001FC'})], 'en', toUrl)).toContain('<title>ABC</title>');
  });

  test('puts the newest item first even when an older one is pinned', () => {
    const feed = buildNewsFeed([item({id: 'old', title: 'Old', isPinned: true, publishedDate: '2026-01-01'}), item({id: 'new', title: 'New'})], 'en', toUrl);
    expect(feed.indexOf('<title>New</title>')).toBeLessThan(feed.indexOf('<title>Old</title>'));
  });

  test('uses Hindi text and links when asked, and English where Hindi is missing', () => {
    const feed = buildNewsFeed([item()], 'hi', toUrl);
    expect(feed).toContain('<title>शिविर शुरू</title>');
    expect(feed).toContain('https://example.test/news/n1?lang=hi');
    expect(feed).toContain('Free &quot;check-ups&quot;');
  });

  test('leaves out a date it cannot read', () => {
    expect(buildNewsFeed([item({publishedDate: 'soon'})], 'en', toUrl)).not.toContain('<pubDate>');
  });

  test('is a valid empty channel when there is no news', () => {
    const feed = buildNewsFeed([], 'en', toUrl);
    expect(feed).toContain('</channel></rss>');
    expect(feed).not.toContain('<item>');
  });
});
