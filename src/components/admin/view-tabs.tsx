'use client';

import {TabList, Tab} from '@astryxdesign/core/TabList';
import {Badge} from '@astryxdesign/core/Badge';

/** Saved-view tabs that are plain links (each view is a shareable URL). */
export function ViewTabs({views, current}: {views: Array<{value: string; label: string; href: string; count?: number}>; current: string}) {
  return (
    <TabList value={current} onChange={() => undefined} hasDivider overflow="auto" >
      {views.map((v) => (
        <Tab key={v.value} value={v.value} label={v.label} href={v.href} endContent={v.count !== undefined ? <Badge variant="neutral" label={String(v.count)} /> : undefined} />
      ))}
    </TabList>
  );
}
