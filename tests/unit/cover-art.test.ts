import {existsSync} from 'node:fs';
import {describe, expect, test} from 'vitest';
import {coverArt} from '@/lib/cover-art';

describe('coverArt', () => {
  test('swaps an icon for its scene', () => {
    expect(coverArt('/illustrations/badges/water.svg')).toBe('/illustrations/covers/water.svg');
    expect(coverArt('/illustrations/city/school.svg?v=3')).toBe('/illustrations/covers/education.svg');
  });

  test('leaves photos, uploads and full scenes alone', () => {
    for (const src of ['/api/gallery/1', 'https://example.org/badges/water.svg', '/illustrations/scenes/home-town.svg', '/illustrations/covers/water.svg']) {
      expect(coverArt(src)).toBe(src);
    }
  });

  test('every scene it points to exists', () => {
    const icons = ['badges/education', 'badges/health', 'badges/water', 'badges/nature', 'badges/livelihood', 'badges/people', 'nature/houses'];
    for (const icon of icons) expect(existsSync(`public${coverArt(`/illustrations/${icon}.svg`)}`)).toBe(true);
  });
});
