'use client';

import type {ReactNode} from 'react';
import {useSearchParams} from 'next/navigation';
import {useAppShellMobile} from '@astryxdesign/core/AppShell';
import {Collapsible} from '@astryxdesign/core/Collapsible';
import {Text} from '@astryxdesign/core/Text';

/** URL keys that change the view, not the filter set, so they do not count as "a filter is active". */
const VIEW_KEYS = new Set(['page', 'view', 'tab', 'dim', 'path', 'sort', 'measure', 'chart']);

/**
 * On phones a long filter bar pushes the results off the first screen.
 * This folds it behind one row there and leaves it untouched on larger screens.
 * It opens by default whenever a filter is already applied, so active filters are never hidden.
 */
export function MobileFold({label = 'Search and filters', children}: {label?: string; children: ReactNode}) {
  const {isMobile} = useAppShellMobile();
  const sp = useSearchParams();
  if (!isMobile) return <>{children}</>;
  const active = [...sp.keys()].filter((k) => !VIEW_KEYS.has(k)).length;
  return (
    <Collapsible trigger={<Text weight="semibold">{active > 0 ? `${label} · ${active} applied` : label}</Text>} defaultIsOpen={active > 0}>
      {children}
    </Collapsible>
  );
}
