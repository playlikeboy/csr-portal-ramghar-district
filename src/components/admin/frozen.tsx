import type {ReactNode} from 'react';
import {RiSnowflakeLine} from '@remixicon/react';
import {formatDateTime} from '@/lib/format';
import type {FreezeInfo} from '@/lib/freeze';

export function FrozenChip() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 border border-portal-active px-1.5 py-0.5 text-caption-1-semibold text-portal-active">
      <RiSnowflakeLine className="size-3.5" aria-hidden="true" />
      Frozen
    </span>
  );
}

/** Says who froze a record, when and why. Shown above everything that is now read-only. */
export function FrozenBanner({info, action}: {info: FreezeInfo; action?: ReactNode}) {
  const by = [info.frozenByName, info.frozenAt ? formatDateTime(info.frozenAt) : ''].filter(Boolean).join(', ');
  return (
    <div
      role="status"
      className="flex min-w-0 flex-col gap-3 border border-s-4 border-border-button-default border-s-portal-active bg-portal-surface-tint p-4 sm:flex-row sm:items-center dark:bg-background-secondary-default"
    >
      <RiSnowflakeLine className="size-6 shrink-0 text-portal-active" aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-body-semibold text-text-primary">Frozen: data is read-only</p>
        <p className="break-words text-body-2-regular text-text-secondary">{[info.reason, by].filter(Boolean).join(' · ')}</p>
      </div>
      {action}
    </div>
  );
}
