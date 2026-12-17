'use client';

import dynamic from 'next/dynamic';
import {Skeleton} from '@/components/base/skeleton/skeleton';
import type {Sector, ProjectStatus} from '@/server/db/schema';
import {SECTOR_META} from '@/lib/format';
import {SECTOR_COLOR_VAR} from './colors';

export interface MapPoint {
  id: string;
  title: string;
  href: string;
  lat: number | null;
  lng: number | null;
  sector: Sector;
  status: ProjectStatus;
  block: string;
  approx: boolean;
  sectorLabel: string;
  statusLabel: string;
  meta?: string;
}

export interface MapBlock {
  name: string;
  nameHi?: string | null;
  lat: number | null;
  lng: number | null;
  count: number;
}

const Inner = dynamic(() => import('./district-map-inner'), {
  ssr: false,
  loading: () => <Skeleton className="h-[480px] w-full rounded-none" />,
});

/**
 * Interactive district map (Leaflet + OpenStreetMap), client-only.
 */
export function DistrictMap({points, blocks = [], height = 520}: {points: MapPoint[]; blocks?: MapBlock[]; height?: number}) {
  const sectors = [...new Set(points.map((p) => p.sector))];
  return (
    <div className="flex flex-col gap-2.5">
      <div className="overflow-hidden rounded-none border border-border-button-default bg-background-primary-default">
        <Inner points={points} blocks={blocks} height={height} />
      </div>
      {sectors.length > 0 ? (
        <div className="flex flex-wrap items-center gap-4">
          {sectors.map((s) => (
            <span key={s} className="inline-flex items-center gap-1.5 text-body-2-regular text-text-secondary">
              <svg width="12" height="12" aria-hidden="true">
                <circle cx="6" cy="6" r="5" fill={SECTOR_COLOR_VAR[s]} />
              </svg>
              <span>{SECTOR_META[s].label}</span>
            </span>
          ))}
        </div>
      ) : null}
      <p className="text-caption-1-regular text-text-tertiary">
        Positions are illustrative and unverified. Dashed markers show sites displayed at block level only (schools, health facilities and other sensitive
        locations are never pinned exactly). Block circles are approximate areas, not official boundaries.
      </p>
    </div>
  );
}
