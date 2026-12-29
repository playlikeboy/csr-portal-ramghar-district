import type {ReactNode} from 'react';
import Link from 'next/link';
import type {RemixiconComponentType} from '@remixicon/react';
import {SurfaceCard, ToneChip} from '@/components/ui/common';
import {cx} from '@/utils/cx';

/* The pieces every signed-in dashboard is built from, so all offices, companies and agencies see the same page. */

export interface JumpLink {
  href: string;
  label: string;
  icon: RemixiconComponentType;
}

export function JumpTiles({links}: {links: JumpLink[]}) {
  return (
    <SurfaceCard dataTour="dash-jumps" title="Jump to work" padding="sm">
      <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {links.map(({href, label, icon: Icon}) => (
          <Link
            key={href}
            href={href}
            className="flex min-h-16 min-w-0 flex-col items-start justify-center gap-1.5 border border-border-button-default bg-background-secondary-default px-3 py-3 transition-colors hover:border-portal-active hover:bg-background-primary-default"
          >
            <Icon className="size-4.5 shrink-0 text-portal-active" aria-hidden="true" />
            <span className="break-words text-caption-1-semibold text-text-primary">{label}</span>
          </Link>
        ))}
      </div>
    </SurfaceCard>
  );
}

export interface KpiLink {
  label: string;
  value: string | number;
  href: string;
  note?: string;
}

/** Large-screen columns, so that a row is always full. */
const KPI_COLUMNS: Record<number, string> = {3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4', 5: 'lg:grid-cols-5', 6: 'lg:grid-cols-3 xl:grid-cols-6', 7: 'lg:grid-cols-4', 8: 'lg:grid-cols-4'};

export function KpiLinks({tiles, dataTour}: {tiles: KpiLink[]; dataTour?: string}) {
  return (
    <div data-tour={dataTour} className={cx('grid min-w-0 grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:grid-cols-3', KPI_COLUMNS[tiles.length] ?? 'lg:grid-cols-4')}>
      {tiles.map((tile) => (
        <Link
          key={tile.label}
          href={tile.href}
          className="flex min-w-0 flex-col justify-between gap-1 overflow-hidden border border-border-button-default border-t-2 border-t-portal-panel-header bg-background-primary-default p-3.5 shadow-2xs transition-all duration-150 hover:-translate-y-0.5 hover:border-portal-active hover:border-t-portal-active hover:shadow-sm sm:p-4"
        >
          <span className="break-words text-body-2-medium text-text-secondary">{tile.label}</span>
          <span className="break-words font-mono text-title-3-semibold text-portal-kpi-accent tabular-nums sm:text-title-2-semibold xl:text-title-1-semibold">{tile.value}</span>
          {tile.note ? <span className="break-words text-caption-1-regular text-text-tertiary">{tile.note}</span> : null}
        </Link>
      ))}
    </div>
  );
}

type Tone = Parameters<typeof ToneChip>[0]['tone'];

export interface LinkRow {
  id: string;
  href: string;
  title: string;
  note?: string;
  chip?: {tone: Tone; label: string};
}

/** A card of links. It is left out when there is nothing in it. */
export function LinkList({title, rows, action, dataTour, showCount = false}: {title: string; rows: LinkRow[]; action?: ReactNode; dataTour?: string; showCount?: boolean}) {
  if (rows.length === 0) return null;
  return (
    <SurfaceCard dataTour={dataTour} title={title} action={showCount ? <ToneChip tone="warning" label={String(rows.length)} /> : action}>
      <div className="flex flex-col divide-y divide-separator-border">
        {rows.map((row) => (
          <Link key={row.id} href={row.href} className="flex min-w-0 items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0 hover:opacity-90">
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="break-words text-body-2-medium text-text-primary">{row.title}</span>
              {row.note ? <span className="break-words text-caption-1-regular text-text-secondary">{row.note}</span> : null}
            </span>
            {row.chip ? <ToneChip tone={row.chip.tone} label={row.chip.label} /> : null}
          </Link>
        ))}
      </div>
    </SurfaceCard>
  );
}

/** The small "See all" link of a card. */
export function CardLink({href, children}: {href: string; children: ReactNode}) {
  return (
    <Link href={href} className="text-body-2-medium text-text-brand hover:underline">
      {children}
    </Link>
  );
}

/** Two cards side by side, or one across the full width when the other has nothing to show. */
export function CardPair({children}: {children: ReactNode}) {
  return <div className="grid min-w-0 grid-cols-1 items-start gap-4 empty:hidden lg:grid-cols-2 lg:[&>*:only-child]:col-span-2">{children}</div>;
}
