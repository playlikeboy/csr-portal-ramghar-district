'use client';

import {MobileFold} from '@/components/ui/mobile-fold';
import {useState, useTransition} from 'react';
import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {MultiSelector} from '@astryxdesign/core/MultiSelector';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {DateInput} from '@astryxdesign/core/DateInput';
import {Selector} from '@astryxdesign/core/Selector';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {Token} from '@astryxdesign/core/Token';
import {Button} from '@astryxdesign/core/Button';
import {Divider} from '@astryxdesign/core/Divider';
import {Collapsible} from '@astryxdesign/core/Collapsible';
import {Spinner} from '@astryxdesign/core/Spinner';
import type {ISODateString} from '@astryxdesign/core/utils';

export interface FacetOpt {
  value: string;
  label: string;
  count: number;
  secondary?: string;
}

export interface FacetDef {
  key: string;
  label: string;
  options: FacetOpt[];
}

export interface FilterState {
  q?: string;
  budgetMin?: number;
  budgetMax?: number;
  benMin?: number;
  benMax?: number;
  from?: string;
  to?: string;
  sort: string;
  view: string;
  selected: Record<string, string[]>;
}

/**
 * URL-driven faceted filters: every change rewrites the query string (shareable, back-button safe)
 * and the server re-renders results and facet counts.
 */
export function ProjectFilters({
  facets,
  state,
  sorts,
  total,
  totalAll,
  showView = true,
}: {
  facets: FacetDef[];
  state: FilterState;
  sorts: Record<string, string>;
  total: number;
  totalAll: number;
  showView?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [q, setQ] = useState(state.q ?? '');

  const push = (mut: (p: URLSearchParams) => void) => {
    const p = new URLSearchParams(params.toString());
    mut(p);
    if (!p.has('pageKeep')) p.delete('page');
    p.delete('pageKeep');
    startTransition(() => router.push(`${pathname}${p.toString() ? `?${p.toString()}` : ''}`, {scroll: false}));
  };
  const setParam = (k: string, v: string | number | undefined | null) =>
    push((p) => {
      if (v === undefined || v === null || v === '') p.delete(k);
      else p.set(k, String(v));
    });
  const setMulti = (k: string, vals: string[]) => push((p) => (vals.length ? p.set(k, vals.join(',')) : p.delete(k)));

  const chips: Array<{key: string; label: string; remove: () => void}> = [];
  if (state.q) chips.push({key: 'q', label: `Search: “${state.q}”`, remove: () => setParam('q', null)});
  for (const f of facets) {
    for (const v of state.selected[f.key] ?? []) {
      const opt = f.options.find((o) => o.value === v);
      chips.push({key: `${f.key}:${v}`, label: `${f.label}: ${opt?.label ?? v}`, remove: () => setMulti(f.key, (state.selected[f.key] ?? []).filter((x) => x !== v))});
    }
  }
  const rangeChip = (k: string, label: string, val?: number | string) => {
    if (val !== undefined) chips.push({key: k, label: `${label} ${typeof val === 'number' ? val.toLocaleString('en-IN') : val}`, remove: () => setParam(k, null)});
  };
  rangeChip('budgetMin', 'Cost ≥ ₹', state.budgetMin);
  rangeChip('budgetMax', 'Cost ≤ ₹', state.budgetMax);
  rangeChip('benMin', 'Beneficiaries ≥', state.benMin);
  rangeChip('benMax', 'Beneficiaries ≤', state.benMax);
  rangeChip('from', 'Published from', state.from);
  rangeChip('to', 'Published to', state.to);

  return (
    <Card padding={4}>
      <VStack gap={3}>
        <HStack gap={3} wrap="wrap" vAlign="end">
          <TextInput
            label="Search projects"
            isLabelHidden
            type="search"
            placeholder="Search title, village, panchayat, department or reference…"
            value={q}
            onChange={setQ}
            onEnter={() => setParam('q', q.trim())}
            startIcon="search"
            hasClear
            width={420}
          />
          <Button label="Search" variant="primary" onClick={() => setParam('q', q.trim())} />
          <Selector label="Sort by" isLabelHidden options={Object.entries(sorts).map(([value, label]) => ({value, label}))} value={state.sort} onChange={(v) => setParam('sort', v === 'newest' ? null : v)} width={220} />
          {showView ? (
            <SegmentedControl label="View" value={state.view} onChange={(v) => setParam('view', v === 'grid' ? null : v)}>
              <SegmentedControlItem value="grid" label="Cards" />
              <SegmentedControlItem value="list" label="Table" />
              <SegmentedControlItem value="map" label="Map" />
            </SegmentedControl>
          ) : null}
          {isPending ? <Spinner size="sm" label="Updating results" /> : null}
        </HStack>

        <MobileFold label="Filters">
          <VStack gap={3}>
        <HStack gap={2} wrap="wrap">
          {facets.map((f) => (
            <MultiSelector
              key={f.key}
              label={f.label}
              isLabelHidden
              placeholder={f.label}
              variant="secondary"
              size="sm"
              hasSearch={f.options.length > 8}
              hasClear
              triggerDisplay="count"
              formatValue={(items) => (items.length ? `${f.label}: ${items.length === 1 ? items[0].label : `${items.length} selected`}` : f.label)}
              options={f.options.map((o) => ({value: o.value, label: `${o.label}${o.secondary ? ` · ${o.secondary}` : ''} (${o.count})`, disabled: o.count === 0 && !(state.selected[f.key] ?? []).includes(o.value)}))}
              value={state.selected[f.key] ?? []}
              onChange={(vals) => setMulti(f.key, vals)}
              width={200}
            />
          ))}
        </HStack>

        <Collapsible trigger={<Text weight="semibold" size="sm">More filters: cost, beneficiaries and publication date</Text>} defaultIsOpen={Boolean(state.budgetMin || state.budgetMax || state.benMin || state.benMax || state.from || state.to)}>
          <HStack gap={3} wrap="wrap" vAlign="end">
            <NumberInput label="Min cost (₹)" value={state.budgetMin} onChange={(v) => setParam('budgetMin', v)} min={0} step={100000} isIntegerOnly hasClear width={170} size="sm" />
            <NumberInput label="Max cost (₹)" value={state.budgetMax} onChange={(v) => setParam('budgetMax', v)} min={0} step={100000} isIntegerOnly hasClear width={170} size="sm" />
            <NumberInput label="Min beneficiaries" value={state.benMin} onChange={(v) => setParam('benMin', v)} min={0} step={100} isIntegerOnly hasClear width={170} size="sm" />
            <NumberInput label="Max beneficiaries" value={state.benMax} onChange={(v) => setParam('benMax', v)} min={0} step={100} isIntegerOnly hasClear width={170} size="sm" />
            <DateInput label="Published from" value={state.from as ISODateString | undefined} onChange={(v) => setParam('from', v)} hasClear width={190} format="date" />
            <DateInput label="Published to" value={state.to as ISODateString | undefined} onChange={(v) => setParam('to', v)} hasClear width={190} format="date" />
          </HStack>
        </Collapsible>

          </VStack>
        </MobileFold>

        <Divider />
        <HStack gap={2} wrap="wrap" vAlign="center">
          <Text weight="semibold" hasTabularNumbers>
            {total} of {totalAll} projects
          </Text>
          {chips.map((c) => (
            <Token key={c.key} label={c.label} size="sm" color="teal" onRemove={c.remove} />
          ))}
          {chips.length > 0 ? <Button label="Clear all filters" variant="ghost" size="sm" onClick={() => startTransition(() => router.push(pathname, {scroll: false}))} /> : null}
        </HStack>
      </VStack>
    </Card>
  );
}
