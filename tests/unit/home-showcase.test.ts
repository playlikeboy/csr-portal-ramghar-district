import {describe, expect, it} from 'vitest';
import {
  DEFAULT_TOKRIE_SHOWCASE,
  defaultPartnerPortals,
  parsePartnerPortals,
  parseTokrieShowcase,
} from '@/lib/home-showcase';

describe('home showcase defaults', () => {
  it('keeps the current landing partner list as the default', () => {
    const items = defaultPartnerPortals();
    expect(items.length).toBeGreaterThan(10);
    expect(items[0]?.name).toContain('Central Coalfields');
    expect(items.every((item) => item.isPublished)).toBe(true);
  });

  it('falls back to defaults when partner JSON is invalid', () => {
    expect(parsePartnerPortals(null).length).toBe(defaultPartnerPortals().length);
  });

  it('keeps an empty saved partner list empty', () => {
    expect(parsePartnerPortals([])).toEqual([]);
  });

  it('keeps the current Tokrie landing copy as the default', () => {
    expect(DEFAULT_TOKRIE_SHOWCASE.eyebrowEn).toBe('District Marketplace · Made in Ramgarh');
    expect(DEFAULT_TOKRIE_SHOWCASE.titleEn).toBe('Ramgarh की Tokrie — Get Authentic Local Products');
    expect(parseTokrieShowcase(null).titleEn).toBe(DEFAULT_TOKRIE_SHOWCASE.titleEn);
  });

  it('reads saved Tokrie copy and uploaded image paths', () => {
    const parsed = parseTokrieShowcase({
      ...DEFAULT_TOKRIE_SHOWCASE,
      titleEn: 'Edited title',
      heroStorageKey: 'home-tokrie/hero/file.jpg',
      logoStorageKey: 'home-tokrie/logo/file.png',
    });
    expect(parsed.titleEn).toBe('Edited title');
    expect(parsed.heroSrc).toBe('/api/home-assets/tokrie/hero');
    expect(parsed.logoSrc).toBe('/api/home-assets/tokrie/logo');
  });
});
