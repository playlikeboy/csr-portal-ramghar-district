import {describe, expect, test} from 'vitest';
import {relatedProjects} from '@/lib/related-projects';
import {searchEntries, type SearchEntry} from '@/lib/site-search';

const entries: SearchEntry[] = [
  {href: '/', label: 'Home', group: 'page'},
  {href: '/reports', label: 'Reports & Downloads', group: 'page'},
  {href: '/projects/a', label: 'Smart classrooms for Gola schools', group: 'project', hint: 'Gola', keywords: 'CSR-RGH-13'},
  {href: '/projects/b', label: 'New school toilets', group: 'project', hint: 'Mandu', keywords: 'CSR-RGH-20'},
  {href: '/news/1', label: 'रामगढ़ में नया विद्यालय', group: 'news'},
];
const hrefs = (query: string, max?: number) => searchEntries(entries, query, max).map((e) => e.href);

describe('searchEntries', () => {
  test('shows only pages before anything is typed', () => {
    expect(hrefs('  ')).toEqual(['/', '/reports']);
  });

  test('needs every word but not in order, across the label and hint', () => {
    expect(hrefs('schools gola')).toEqual(['/projects/a']);
    expect(hrefs('mandu gola')).toEqual([]);
  });

  test('finds a project by its reference number, ignoring case', () => {
    expect(hrefs('csr-rgh-20')).toEqual(['/projects/b']);
  });

  test('puts a label that starts with the query first', () => {
    expect(hrefs('s')[0]).toBe('/projects/a');
  });

  test('matches Hindi text', () => {
    expect(hrefs('विद्यालय')).toEqual(['/news/1']);
  });

  test('caps each group', () => {
    expect(hrefs('school', 1)).toHaveLength(1);
  });
});

describe('relatedProjects', () => {
  const p = (slug: string, sector: string, blockName: string, publishedAt: string | null = null) => ({slug, sector, blockName, publishedAt});
  const current = p('x', 'EDUCATION', 'Gola');

  test('ranks sector and block together above either alone, and leaves out the current and unrelated ones', () => {
    const all = [current, p('block', 'SPORTS', 'Gola'), p('none', 'SPORTS', 'Mandu'), p('sector', 'EDUCATION', 'Mandu'), p('both', 'EDUCATION', 'Gola')];
    expect(relatedProjects(current, all).map((x) => x.slug)).toEqual(['both', 'sector', 'block']);
  });

  test('puts newer projects first when equally close, and respects the limit', () => {
    const all = [p('old', 'EDUCATION', 'Gola', '2026-01-01'), p('undated', 'EDUCATION', 'Gola'), p('new', 'EDUCATION', 'Gola', '2026-06-01')];
    expect(relatedProjects(current, all, 2).map((x) => x.slug)).toEqual(['new', 'old']);
  });
});
