import Link from 'next/link';
import {RiCloseLine} from '@remixicon/react';

export function FilterChips({chips, clearHref}: {chips: Array<{key: string; label: string; removeHref: string}>; clearHref: string}) {
  if (chips.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-caption-1-regular text-text-secondary">Filtered by:</span>
      {chips.map((c) => (
        <Link
          key={c.key}
          href={c.removeHref}
          aria-label={`Remove filter ${c.label}`}
          className="inline-flex items-center gap-1 rounded-full bg-status-cyan-background px-2.5 py-1 text-caption-1-medium text-status-cyan-text hover:opacity-80"
        >
          <span>{c.label}</span>
          <RiCloseLine className="size-3.5" aria-hidden />
        </Link>
      ))}
      <Link href={clearHref} className="text-caption-1-medium text-text-secondary hover:text-text-primary hover:underline">
        Clear all
      </Link>
    </div>
  );
}
