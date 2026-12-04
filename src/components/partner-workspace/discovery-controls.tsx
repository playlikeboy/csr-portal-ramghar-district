'use client';

import {useState} from 'react';
import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {HStack} from '@astryxdesign/core/Stack';
import {Selector} from '@astryxdesign/core/Selector';
import {Switch} from '@astryxdesign/core/Switch';
import {NumberInput} from '@astryxdesign/core/NumberInput';

const SORTS = [
  {value: 'match', label: 'Best match for us'},
  {value: 'newest', label: 'Newest listings'},
  {value: 'budget_asc', label: 'Estimated cost: low to high'},
  {value: 'budget_desc', label: 'Estimated cost: high to low'},
  {value: 'beneficiaries', label: 'Most beneficiaries'},
  {value: 'cost_per_beneficiary', label: 'Lowest cost per beneficiary'},
];

/** Range, toggle and sort controls for project discovery. All state lives in the URL. */
export function DiscoveryControls({showSaved = true}: {showSaved?: boolean}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const lakh = (k: string) => {
    const v = params.get(k);
    return v ? Number(v) / 1e5 : null;
  };
  const [min, setMin] = useState<number | null>(lakh('budgetMin'));
  const [max, setMax] = useState<number | null>(lakh('budgetMax'));
  const [ben, setBen] = useState<number | null>(params.get('beneficiariesMin') ? Number(params.get('beneficiariesMin')) : null);

  const push = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '') next.delete(k);
      else next.set(k, v);
    }
    next.delete('page');
    const s = next.toString();
    router.push(s ? `${pathname}?${s}` : pathname);
  };
  const flag = (k: string) => params.get(k) === '1';

  return (
    <HStack gap={3} wrap="wrap" vAlign="end">
      <NumberInput
        label="Min. cost (₹ lakh)"
        value={min}
        min={0}
        hasClear
        width={150}
        onChange={(v) => {
          const n = typeof v === 'number' && Number.isFinite(v) ? v : null;
          setMin(n);
          push({budgetMin: n && n > 0 ? String(Math.round(n * 1e5)) : null});
        }}
      />
      <NumberInput
        label="Max. cost (₹ lakh)"
        value={max}
        min={0}
        hasClear
        width={150}
        onChange={(v) => {
          const n = typeof v === 'number' && Number.isFinite(v) ? v : null;
          setMax(n);
          push({budgetMax: n && n > 0 ? String(Math.round(n * 1e5)) : null});
        }}
      />
      <NumberInput
        label="Min. beneficiaries"
        value={ben}
        min={0}
        isIntegerOnly
        hasClear
        width={150}
        onChange={(v) => {
          const n = typeof v === 'number' && Number.isFinite(v) ? v : null;
          setBen(n);
          push({beneficiariesMin: n && n > 0 ? String(Math.round(n)) : null});
        }}
      />
      <Selector label="Sort by" options={SORTS} value={params.get('sort') ?? 'match'} onChange={(v) => push({sort: v === 'match' ? null : v})} width={240} />
      <Switch label="Strong matches only" description="Match score 50+" value={flag('matches')} onChange={(c) => push({matches: c ? '1' : null})} />
      <Switch label="Still seeking partners" value={flag('open')} onChange={(c) => push({open: c ? '1' : null})} />
      {showSaved ? <Switch label="Saved only" value={flag('saved')} onChange={(c) => push({saved: c ? '1' : null})} /> : null}
    </HStack>
  );
}
