import {describe, expect, test} from 'vitest';
import {BLOCK_LABEL_POINTS, districtShape} from '@/components/map/block-shapes';
import {BLOCK_BOUNDARIES, DISTRICT_BOUNDARY, type BoundaryPoint} from '@/components/map/ramgarh-boundaries';

const SIX_BLOCKS = ['Chitarpur', 'Dulmi', 'Gola', 'Mandu', 'Patratu', 'Ramgarh'];

function contains(ring: readonly BoundaryPoint[], [lat, lng]: BoundaryPoint): boolean {
  return ring.reduce((inside, [aLat, aLng], i) => {
    const [bLat, bLng] = ring[(i + ring.length - 1) % ring.length];
    const crosses = aLat > lat !== bLat > lat && lng < ((bLng - aLng) * (lat - aLat)) / (bLat - aLat) + aLng;
    return crosses ? !inside : inside;
  }, false);
}

describe('Ramgarh boundaries', () => {
  test('covers the six blocks of the district once each', () => {
    expect(BLOCK_BOUNDARIES.map((b) => b.name).sort()).toEqual(SIX_BLOCKS);
  });

  test('keeps every label inside its own block', () => {
    for (const {name, rings} of BLOCK_BOUNDARIES) {
      expect(rings.some((ring) => contains(ring, BLOCK_LABEL_POINTS[name])), name).toBe(true);
    }
  });

  test('keeps every label inside the district', () => {
    for (const point of Object.values(BLOCK_LABEL_POINTS)) expect(contains(DISTRICT_BOUNDARY, point)).toBe(true);
  });
});

describe('districtShape', () => {
  test('fits the drawing inside the requested width and padding', () => {
    const shape = districtShape(420, 10);
    const numbers = shape.outline.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
    const xs = numbers.filter((_, i) => i % 2 === 0);
    const ys = numbers.filter((_, i) => i % 2 === 1);

    expect(Math.min(...xs)).toBeCloseTo(10, 0);
    expect(Math.max(...xs)).toBeCloseTo(410, 0);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(10);
    expect(Math.max(...ys)).toBeLessThanOrEqual(shape.height - 9);
  });

  test('draws both parts of Ramgarh block', () => {
    const ramgarh = districtShape(420).blocks.find((b) => b.name === 'Ramgarh');
    expect(ramgarh?.path.match(/M/g)).toHaveLength(2);
  });

  test('scales in proportion', () => {
    expect(districtShape(840).height).toBeCloseTo(districtShape(420).height * 2, -1);
  });
});
