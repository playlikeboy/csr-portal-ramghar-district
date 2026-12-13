'use client';

import {useState} from 'react';
import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {SegmentedControl, SegmentedControlItem} from '@/components/base/segmented-control/segmented-control';

const iso = (d: Date) => d.toISOString().slice(0, 10);

export function DateRangeFilter({label = 'Proposals created'}: {label?: string}) {
  const router = useRouter();
  const pathname = usePathname() ?? '';
  const sp = useSearchParams();
  const [{fy, ninetyDaysAgo}] = useState(() => {
    const now = new Date();
    return {
      fy: now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1,
      ninetyDaysAgo: iso(new Date(Date.now() - 90 * 86400000)),
    };
  });
  const set = (from: string | null, to: string | null) => {
    const next = new URLSearchParams(sp.toString());
    if (from) next.set('from', from);
    else next.delete('from');
    if (to) next.set('to', to);
    else next.delete('to');
    const s = next.toString();
    router.push(`${pathname}${s ? `?${s}` : ''}`, {scroll: false});
  };
  const presets: Record<string, [string | null, string | null]> = {
    all: [null, null],
    '90d': [ninetyDaysAgo, null],
    fy: [`${fy}-04-01`, `${fy + 1}-03-31`],
    pfy: [`${fy - 1}-04-01`, `${fy}-03-31`],
  };
  const from = sp.get('from');
  const to = sp.get('to');
  const current = Object.entries(presets).find(([, [f, t]]) => f === from && t === to)?.[0] ?? 'custom';

  return (
    <div className="flex flex-wrap items-end gap-3">
      <SegmentedControl
        aria-label={`${label}: period`}
        selectedKeys={current === 'custom' ? new Set() : new Set([current])}
        onSelectionChange={(keys) => {
          const v = String([...keys][0] ?? '');
          if (v && presets[v]) set(...presets[v]);
        }}
      >
        <SegmentedControlItem id="all">All time</SegmentedControlItem>
        <SegmentedControlItem id="90d">90 days</SegmentedControlItem>
        <SegmentedControlItem id="fy">{`FY ${String(fy).slice(2)}–${String(fy + 1).slice(2)}`}</SegmentedControlItem>
        <SegmentedControlItem id="pfy">{`FY ${String(fy - 1).slice(2)}–${String(fy).slice(2)}`}</SegmentedControlItem>
      </SegmentedControl>
      <Input size="small" type="date" label="From" value={from ?? ''} onChange={(v) => set(v || null, to)} className="w-40" />
      <Input size="small" type="date" label="To" value={to ?? ''} onChange={(v) => set(from, v || null)} className="w-40" />
      {from || to ? (
        <Button size="small" variant="ghost" onClick={() => set(null, null)}>
          Reset
        </Button>
      ) : null}
    </div>
  );
}
