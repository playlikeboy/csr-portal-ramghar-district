'use client';

import Link from 'next/link';
import {Counter} from '@/components/base/badges/counter';
import {cx} from '@/utils/cx';

export function ViewTabs({views, current}: {views: Array<{value: string; label: string; href: string; count?: number}>; current: string}) {
  return (
    <nav aria-label="Views" className="flex w-full items-center gap-1 overflow-x-auto border-b border-separator-border">
      {views.map((v) => {
        const active = v.value === current;
        return (
          <Link
            key={v.value}
            href={v.href}
            aria-current={active ? 'page' : undefined}
            className={cx(
              'inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-2 text-body-medium whitespace-nowrap transition-colors',
              active
                ? 'border-accent-600 font-medium text-accent-600'
                : 'border-transparent text-text-secondary hover:text-text-primary',
            )}
          >
            <span>{v.label}</span>
            {v.count !== undefined ? <Counter color={active ? 'primary' : 'neutral'}>{v.count}</Counter> : null}
          </Link>
        );
      })}
    </nav>
  );
}
