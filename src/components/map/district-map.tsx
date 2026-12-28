'use client';

import {useCallback, useMemo, useState} from 'react';
import dynamic from 'next/dynamic';
import {RiFocus3Line} from '@remixicon/react';
import {Skeleton} from '@/components/base/skeleton/skeleton';
import type {Sector, ProjectStatus} from '@/server/db/schema';
import {SECTOR_META} from '@/lib/format';
import {useLocale, useT} from '@/lib/i18n/client';
import {cx} from '@/utils/cx';
import {BLOCK_COLOR_VAR, SECTOR_COLOR_VAR} from './colors';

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

export interface DistrictMapProps {
  points: MapPoint[];
  blocks?: MapBlock[];
  height?: number;
  /** Block to open on, e.g. the one a single project sits in. */
  initialBlock?: string;
}

const NO_BLOCKS: MapBlock[] = [];

const Inner = dynamic(() => import('./district-map-inner'), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full rounded-none" />,
});

const chipClass = (isOn: boolean) =>
  cx(
    'inline-flex min-h-9 cursor-pointer items-center gap-1.5 border px-2.5 text-body-2-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
    isOn
      ? 'border-portal-navy bg-portal-navy text-portal-navy-foreground'
      : 'border-border-button-default bg-background-primary-default text-text-primary hover:border-portal-active hover:bg-portal-surface-tint',
  );

/** Interactive district map (Leaflet + OpenStreetMap), client-only. Pick a block to zoom to it. */
export function DistrictMap({points, blocks = NO_BLOCKS, height = 520, initialBlock}: DistrictMapProps) {
  const isHi = useLocale() === 'hi';
  const t = useT();
  const [focusBlock, setFocusBlock] = useState<string | null>(initialBlock ?? null);
  const pickBlock = useCallback((name: string) => setFocusBlock((current) => (current === name ? null : name)), []);
  const sectors = useMemo(() => [...new Set(points.map((p) => p.sector))], [points]);
  const hasApprox = points.some((p) => p.approx);

  return (
    <div className="flex flex-col gap-2.5">
      {blocks.length > 0 ? (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={isHi ? 'प्रखंड पर ज़ूम करें' : 'Zoom to a block'}>
          <button type="button" aria-pressed={focusBlock === null} onClick={() => setFocusBlock(null)} className={chipClass(focusBlock === null)}>
            <RiFocus3Line className="size-4" aria-hidden />
            {isHi ? 'पूरा ज़िला' : 'Whole district'}
          </button>
          {blocks.map((b) => (
            <button key={b.name} type="button" aria-pressed={focusBlock === b.name} onClick={() => pickBlock(b.name)} className={chipClass(focusBlock === b.name)}>
              <span aria-hidden className="size-2.5 shrink-0" style={{backgroundColor: BLOCK_COLOR_VAR[b.name]}} />
              {isHi && b.nameHi ? b.nameHi : b.name}
            </button>
          ))}
        </div>
      ) : null}
      <div className="isolate overflow-hidden rounded-none border border-border-button-default bg-background-primary-default" style={{height: `min(${height}px, 70svh)`}}>
        <Inner points={points} blocks={blocks} focusBlock={focusBlock} isHi={isHi} onPickBlock={pickBlock} />
      </div>
      {sectors.length > 0 ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {sectors.map((s) => (
            <span key={s} className="inline-flex items-center gap-1.5 text-body-2-regular text-text-secondary">
              <svg width="12" height="12" aria-hidden="true">
                <circle cx="6" cy="6" r="5" fill={SECTOR_COLOR_VAR[s]} />
              </svg>
              <span>{t.tax.sectors[s]?.label ?? SECTOR_META[s].label}</span>
            </span>
          ))}
        </div>
      ) : null}
      <p className="text-caption-1-regular text-text-tertiary">
        {isHi ? 'सीमाएँ सांकेतिक हैं (OpenStreetMap)।' : 'Boundaries are indicative (OpenStreetMap).'}
        {hasApprox ? (isHi ? ' बिंदीदार घेरे: स्थान केवल प्रखंड स्तर पर।' : ' Dashed dots: location shown at block level only.') : ''}
      </p>
    </div>
  );
}
