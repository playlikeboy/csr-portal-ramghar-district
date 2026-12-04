'use client';

import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {DateInput} from '@astryxdesign/core/DateInput';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/Stack';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';

type ISODate = `${number}${number}${number}${number}-${number}${number}-${number}${number}`;

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** URL-driven date range (?from=&to=) with quick presets. */
export function DateRangeFilter({label = 'Proposals created'}: {label?: string}) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const set = (from: string | null, to: string | null) => {
    const next = new URLSearchParams(sp.toString());
    if (from) next.set('from', from);
    else next.delete('from');
    if (to) next.set('to', to);
    else next.delete('to');
    const s = next.toString();
    router.push(`${pathname}${s ? `?${s}` : ''}`, {scroll: false});
  };
  const now = new Date();
  const fy = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  const presets: Record<string, [string | null, string | null]> = {
    all: [null, null],
    '90d': [iso(new Date(Date.now() - 90 * 86400000)), null],
    fy: [`${fy}-04-01`, `${fy + 1}-03-31`],
    pfy: [`${fy - 1}-04-01`, `${fy}-03-31`],
  };
  const from = sp.get('from');
  const to = sp.get('to');
  const current = Object.entries(presets).find(([, [f, t]]) => f === from && t === to)?.[0] ?? 'custom';
  return (
    <HStack gap={2} vAlign="end" wrap="wrap">
      <SegmentedControl label={`${label}: period`} value={current} onChange={(v) => v !== 'custom' && presets[v] && set(...presets[v])} size="sm">
        <SegmentedControlItem value="all" label="All time" />
        <SegmentedControlItem value="90d" label="90 days" />
        <SegmentedControlItem value="fy" label={`FY ${String(fy).slice(2)}–${String(fy + 1).slice(2)}`} />
        <SegmentedControlItem value="pfy" label={`FY ${String(fy - 1).slice(2)}–${String(fy).slice(2)}`} />
      </SegmentedControl>
      <DateInput label="From" value={(from ?? undefined) as ISODate | undefined} onChange={(v) => set(v ?? null, to)} />
      <DateInput label="To" value={(to ?? undefined) as ISODate | undefined} onChange={(v) => set(from, v ?? null)} />
      {from || to ? <Button label="Reset" variant="ghost" onClick={() => set(null, null)} /> : null}
    </HStack>
  );
}
