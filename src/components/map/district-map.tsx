'use client';

import dynamic from 'next/dynamic';
import {Skeleton} from '@astryxdesign/core/Skeleton';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {Card} from '@astryxdesign/core/Card';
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
  /** True when the position is the block centroid (sensitive site or no verified coordinates). */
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
  loading: () => <Skeleton height={480} width="100%" />,
});

/**
 * Interactive district map (Leaflet + OpenStreetMap), client-only.
 * Sensitive sites are already reduced to block level by the server; they render as dashed markers.
 */
export function DistrictMap({points, blocks = [], height = 520}: {points: MapPoint[]; blocks?: MapBlock[]; height?: number}) {
  const sectors = [...new Set(points.map((p) => p.sector))];
  return (
    <VStack gap={2}>
      <Card padding={0}>
        <Inner points={points} blocks={blocks} height={height} />
      </Card>
      <HStack gap={3} wrap="wrap" vAlign="center">
        {sectors.map((s) => (
          <HStack key={s} gap={1} vAlign="center">
            <svg width="12" height="12" aria-hidden="true">
              <circle cx="6" cy="6" r="5" fill={SECTOR_COLOR_VAR[s]} />
            </svg>
            <Text type="supporting" size="sm">
              {SECTOR_META[s].label}
            </Text>
          </HStack>
        ))}
      </HStack>
      <Text type="supporting" size="sm" as="p">
        Positions are illustrative and unverified. Dashed markers show sites displayed at block level only (schools, health facilities and other sensitive
        locations are never pinned exactly). Block circles are approximate areas, not official boundaries.
      </Text>
    </VStack>
  );
}
