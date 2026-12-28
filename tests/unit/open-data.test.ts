import {describe, expect, test} from 'vitest';
import {toGeoDataset, toOpenDataset} from '@/lib/open-data';
import type {PublicProjectRow} from '@/server/services/public';

const toUrl = (path: string) => `https://example.test${path}`;

const row = (over: Partial<PublicProjectRow> = {}): PublicProjectRow => ({
  id: 'internal-id', slug: 'new-classrooms', referenceNumber: 'RMG-001', title: 'New classrooms', sector: 'EDUCATION', status: 'PUBLISHED',
  readinessStatus: 'READY', departmentId: 'dept-id', departmentName: 'Education', blockId: 'block-id', blockName: 'Gola', blockNameHi: 'गोला',
  panchayat: null, village: null, estimatedBudget: 500000, approvedBudget: 450000, targetBeneficiaries: 120, needStatement: 'Need', publishedAt: null,
  coverImageUrl: null, isDemo: false, lat: 23.5, lng: 85.7, isApproxLocation: true, partnerOrgIds: ['org-id'], agencyOrgIds: [], funderOrgIds: ['org-id'],
  approvedAt: null, startDate: null, expectedCompletionDate: null, fy: '2026-27', startYear: null, progressPct: null, progressBand: 'NONE', schedule: 'ON_TRACK',
  funding: [], fin: {commit: 300000, released: 1, reported: 2, verified: 100000, other: 3}, ...over,
} as PublicProjectRow);

describe('toOpenDataset', () => {
  test('lists projects with a full link and the time it was made', () => {
    const data = toOpenDataset([row()], toUrl, new Date('2026-12-28T00:00:00Z'));

    expect(data.count).toBe(1);
    expect(data.generatedAt).toBe('2026-12-28T00:00:00.000Z');
    expect(data.projects[0]).toMatchObject({reference: 'RMG-001', url: 'https://example.test/projects/new-classrooms', csrCommittedInr: 300000, csrSpentVerifiedInr: 100000});
  });

  test('never publishes internal ids', () => {
    const text = JSON.stringify([toOpenDataset([row()], toUrl, new Date()), toGeoDataset([row()], toUrl)]);
    for (const id of ['internal-id', 'dept-id', 'block-id', 'org-id']) expect(text).not.toContain(id);
  });

  test('says when the point is only the centre of the block', () => {
    expect(toOpenDataset([row()], toUrl, new Date()).projects[0].location).toEqual({latitude: 23.5, longitude: 85.7, isApproximate: true});
  });
});

describe('toGeoDataset', () => {
  test('writes longitude before latitude', () => {
    expect(toGeoDataset([row()], toUrl).features[0].geometry).toEqual({type: 'Point', coordinates: [85.7, 23.5]});
  });

  test('keeps a project without a point, with no geometry', () => {
    const [feature] = toGeoDataset([row({lat: null, lng: null})], toUrl).features;
    expect(feature.geometry).toBeNull();
    expect(feature.properties.isApproximateLocation).toBeNull();
  });
});
