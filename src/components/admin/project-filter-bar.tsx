'use client';

import {useState, useTransition} from 'react';
import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {Accordion, AccordionItem} from '@/components/base/accordion/accordion';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {NumberField} from '@/components/base/number-field/number-field';
import {SearchField} from '@/components/base/search-field/search-field';
import {Select, SelectItem} from '@/components/base/select/select';
import {MobileFold} from '@/components/ui/mobile-fold';
import {MultiSelect} from '@/components/ui/multi-select';

export interface FacetOption {
  value: string;
  label: string;
  count: number;
}

export interface FilterBarFacets {
  sector?: FacetOption[];
  block?: FacetOption[];
  panchayat?: FacetOption[];
  department?: FacetOption[];
  status?: FacetOption[];
  readiness?: FacetOption[];
}

export function ProjectFilterBar({
  facets,
  sorts,
  hide = [],
  searchPlaceholder = 'Search title, reference, need, village…',
}: {
  facets: FilterBarFacets;
  sorts: Record<string, string>;
  hide?: Array<'sector' | 'block' | 'panchayat' | 'department' | 'status' | 'readiness' | 'budget' | 'beneficiaries' | 'dates' | 'demo'>;
  searchPlaceholder?: string;
}) {
  const router = useRouter();
  const pathname = usePathname() ?? '';
  const sp = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const urlQ = sp.get('q') ?? '';
  const [prevUrlQ, setPrevUrlQ] = useState(urlQ);
  const [q, setQ] = useState(urlQ);

  if (urlQ !== prevUrlQ) {
    setPrevUrlQ(urlQ);
    setQ(urlQ);
  }

  const push = (updates: Record<string, string | string[] | number | null | undefined>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0)) next.delete(k);
      else next.set(k, Array.isArray(v) ? v.join(',') : String(v));
    }
    next.delete('page');
    const s = next.toString();
    startTransition(() => router.push(`${pathname}${s ? `?${s}` : ''}`, {scroll: false}));
  };

  const multi = (key: keyof FilterBarFacets, label: string) => {
    if (hide.includes(key)) return null;
    const opts = facets[key] ?? [];
    const selected = (sp.get(key) ?? '').split(',').filter(Boolean);
    const merged = [...opts, ...selected.filter((s) => !opts.some((o) => o.value === s)).map((s) => ({value: s, label: s, count: 0}))];
    return (
      <MultiSelect
        key={key}
        label={label}
        hasSearch={merged.length > 6}
        options={merged.map((o) => ({value: o.value, label: `${o.label} (${o.count})`}))}
        value={selected}
        onChange={(v) => push({[key]: v})}
      />
    );
  };

  const numParam = (k: string) => {
    const v = sp.get(k);
    return v === null || v === '' ? undefined : Number(v);
  };
  const activeCount = [...sp.keys()].filter((k) => !['page', 'pageSize', 'sort', 'view'].includes(k)).length;
  const moreOpen = Boolean(sp.get('budgetMin') || sp.get('budgetMax') || sp.get('benMin') || sp.get('benMax') || sp.get('from') || sp.get('to'));

  return (
    <div className="flex flex-col gap-3 rounded-none border border-border-button-default bg-background-primary-default p-4 shadow-2xs">
      <div className="flex flex-wrap items-end gap-2.5">
        <div className="w-full min-w-0 flex-1 sm:min-w-[220px]">
          <SearchField
            aria-label="Search projects"
            placeholder={searchPlaceholder}
            value={q}
            onChange={setQ}
            onSubmit={() => push({q: q.trim()})}
            onClear={() => push({q: null})}
            shape="rounded"
          />
        </div>
        <Button variant="primary" size="medium" disabled={isPending} onClick={() => push({q: q.trim()})}>
          {isPending ? 'Searching…' : 'Search'}
        </Button>
        <Select
          aria-label="Sort by"
          selectedKey={sp.get('sort') ?? 'updated'}
          onSelectionChange={(k) => {
            const v = String(k ?? 'updated');
            push({sort: v === 'updated' ? null : v});
          }}
          className="w-full sm:w-48"
        >
          {Object.entries(sorts).map(([value, label]) => (
            <SelectItem key={value} id={value}>
              {label}
            </SelectItem>
          ))}
        </Select>
        {activeCount > 0 ? (
          <Button variant="ghost" size="small" onClick={() => startTransition(() => router.push(pathname, {scroll: false}))}>
            {`Clear all filters (${activeCount})`}
          </Button>
        ) : null}
      </div>

      <MobileFold label="Filters">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            {multi('sector', 'Sector')}
            {multi('block', 'Block')}
            {multi('panchayat', 'Panchayat')}
            {multi('department', 'Department')}
            {multi('status', 'Status')}
            {multi('readiness', 'Readiness')}
          </div>
          <Accordion variant="separated" defaultExpandedKeys={moreOpen ? ['more'] : []}>
            <AccordionItem id="more" title="More filters — budget, beneficiaries, dates">
              <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2 lg:grid-cols-4">
                {!hide.includes('budget') ? (
                  <>
                    <NumberField
                      size="small"
                      label="Min budget (₹ lakh)"
                      minValue={0}
                      value={numParam('budgetMin') !== undefined ? numParam('budgetMin')! / 1e5 : undefined}
                      onChange={(v) => push({budgetMin: Number.isFinite(v) ? Math.round(v * 1e5) : null})}
                    />
                    <NumberField
                      size="small"
                      label="Max budget (₹ lakh)"
                      minValue={0}
                      value={numParam('budgetMax') !== undefined ? numParam('budgetMax')! / 1e5 : undefined}
                      onChange={(v) => push({budgetMax: Number.isFinite(v) ? Math.round(v * 1e5) : null})}
                    />
                  </>
                ) : null}
                {!hide.includes('beneficiaries') ? (
                  <>
                    <NumberField
                      size="small"
                      label="Min beneficiaries"
                      minValue={0}
                      value={numParam('benMin')}
                      onChange={(v) => push({benMin: Number.isFinite(v) ? v : null})}
                    />
                    <NumberField
                      size="small"
                      label="Max beneficiaries"
                      minValue={0}
                      value={numParam('benMax')}
                      onChange={(v) => push({benMax: Number.isFinite(v) ? v : null})}
                    />
                  </>
                ) : null}
                {!hide.includes('dates') ? (
                  <>
                    <Input size="small" type="date" label="Created from" value={sp.get('from') ?? ''} onChange={(v) => push({from: v || null})} />
                    <Input size="small" type="date" label="Created to" value={sp.get('to') ?? ''} onChange={(v) => push({to: v || null})} />
                  </>
                ) : null}
                {!hide.includes('demo') ? (
                  <Select
                    size="sm"
                    label="Record type"
                    selectedKey={sp.get('demo') ?? 'all'}
                    onSelectionChange={(k) => {
                      const v = String(k ?? 'all');
                      push({demo: v === 'all' ? null : v});
                    }}
                  >
                    <SelectItem id="all">All records</SelectItem>
                    <SelectItem id="exclude">Exclude demo records</SelectItem>
                    <SelectItem id="only">Demo records only</SelectItem>
                  </Select>
                ) : null}
              </div>
            </AccordionItem>
          </Accordion>
        </div>
      </MobileFold>
    </div>
  );
}
