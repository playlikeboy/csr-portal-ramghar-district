/** Server-safe helper to build DistrictMap points (shared by public and admin maps). */
import type {Sector, ProjectStatus} from '@/server/db/schema';
import {SECTOR_META} from '@/lib/format';
import {STATUS_META} from '@/server/workflow';
import type {MapPoint} from './district-map';

export function toMapPoints(
  rows: Array<{
    id: string;
    title: string;
    lat: number | null;
    lng: number | null;
    sector: Sector;
    status: ProjectStatus;
    blockName: string;
    isApproxLocation: boolean;
    slug?: string;
    href?: string;
    meta?: string;
  }>,
): MapPoint[] {
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    href: r.href ?? `/projects/${r.slug}`,
    lat: r.lat,
    lng: r.lng,
    sector: r.sector,
    status: r.status,
    block: r.blockName,
    approx: r.isApproxLocation,
    sectorLabel: SECTOR_META[r.sector].label,
    statusLabel: STATUS_META[r.status].label,
    meta: r.meta,
  }));
}
