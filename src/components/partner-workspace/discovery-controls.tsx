'use client';

import {useState} from 'react';
import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {NumberField} from '@/components/base/number-field/number-field';
import {Select, SelectItem} from '@/components/base/select/select';
import {Switch} from '@/components/base/switch/switch';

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
    <div className="flex flex-wrap items-end gap-4">
      <div className="w-40">
        <NumberField
          label="Min. cost (₹ lakh)"
          value={min ?? NaN}
          minValue={0}
          hideSteppers
          onChange={(v) => {
            const n = typeof v === 'number' && Number.isFinite(v) ? v : null;
            setMin(n);
            push({budgetMin: n && n > 0 ? String(Math.round(n * 1e5)) : null});
          }}
        />
      </div>
      <div className="w-40">
        <NumberField
          label="Max. cost (₹ lakh)"
          value={max ?? NaN}
          minValue={0}
          hideSteppers
          onChange={(v) => {
            const n = typeof v === 'number' && Number.isFinite(v) ? v : null;
            setMax(n);
            push({budgetMax: n && n > 0 ? String(Math.round(n * 1e5)) : null});
          }}
        />
      </div>
      <div className="w-40">
        <NumberField
          label="Min. beneficiaries"
          value={ben ?? NaN}
          minValue={0}
          hideSteppers
          onChange={(v) => {
            const n = typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : null;
            setBen(n);
            push({beneficiariesMin: n && n > 0 ? String(n) : null});
          }}
        />
      </div>
      <div className="w-56">
        <Select
          label="Sort by"
          selectedKey={params.get('sort') ?? 'match'}
          onSelectionChange={(k) => push({sort: !k || String(k) === 'match' ? null : String(k)})}
        >
          {SORTS.map((s) => (
            <SelectItem key={s.value} id={s.value}>
              {s.label}
            </SelectItem>
          ))}
        </Select>
      </div>
      <div className="flex flex-wrap items-center gap-4 pb-1.5">
        <Switch isSelected={flag('matches')} onChange={(c) => push({matches: c ? '1' : null})}>
          Strong matches (50+)
        </Switch>
        <Switch isSelected={flag('open')} onChange={(c) => push({open: c ? '1' : null})}>
          Still seeking partners
        </Switch>
        {showSaved ? (
          <Switch isSelected={flag('saved')} onChange={(c) => push({saved: c ? '1' : null})}>
            Saved only
          </Switch>
        ) : null}
      </div>
    </div>
  );
}
