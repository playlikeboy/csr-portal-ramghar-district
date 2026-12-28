import Link from 'next/link';
import {RiCheckLine} from '@remixicon/react';
import {SectorBadge} from '@/components/illustrations';
import {cx} from '@/utils/cx';

type SectorOption = {
  sector: string;
  label: string;
  count: number;
  isSelected: boolean;
  /** Current filters with this sector switched on, or off when it is already on. */
  href: string;
};

/** Sector chips that filter the list. They are links, so they work before scripts load and can be shared. */
export function SectorToggles({label, options}: {label: string; options: SectorOption[]}) {
  const shown = options.filter((o) => o.count > 0 || o.isSelected);
  if (shown.length === 0) return null;
  return (
    <ul aria-label={label} className="flex flex-wrap items-center gap-2">
      {shown.map((o) => (
        <li key={o.sector}>
          <Link
            href={o.href}
            scroll={false}
            aria-current={o.isSelected ? 'true' : undefined}
            className={cx(
              'inline-flex items-center gap-2 border px-2 py-1 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
              o.isSelected
                ? 'border-portal-active bg-portal-surface-tint'
                : 'border-border-button-default bg-background-primary-default hover:border-portal-active hover:bg-portal-surface-tint',
            )}
          >
            <SectorBadge
              sector={o.sector}
              label={o.label}
              badgeClassName="h-7 w-10"
              width={40}
              height={28}
              labelClassName="text-caption-1-medium"
            />
            <span className="font-mono text-caption-1-medium text-text-tertiary tabular-nums">{o.count}</span>
            {o.isSelected ? <RiCheckLine className="size-4 shrink-0 text-portal-active" aria-hidden /> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
