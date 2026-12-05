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
import {fmt, useLocale, useT} from '@/lib/i18n/client';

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
  /** Show under "More filters" instead of the main row. */
  isMore?: boolean;
  /** Hide options with no matching projects (unless selected). Useful for long lists like villages. */
  hideEmpty?: boolean;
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
  const L = useT().explore.filters;
  const locale = useLocale();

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
  if (state.q) chips.push({key: 'q', label: fmt(L.chipSearch, {q: state.q}), remove: () => setParam('q', null)});
  for (const f of facets) {
    for (const v of state.selected[f.key] ?? []) {
      const opt = f.options.find((o) => o.value === v);
      chips.push({key: `${f.key}:${v}`, label: `${f.label}: ${opt?.label ?? v}`, remove: () => setMulti(f.key, (state.selected[f.key] ?? []).filter((x) => x !== v))});
    }
  }
  const rangeChip = (k: string, label: string, val?: number | string) => {
    if (val !== undefined) chips.push({key: k, label: `${label} ${typeof val === 'number' ? val.toLocaleString(locale === 'hi' ? 'hi-IN' : 'en-IN') : val}`, remove: () => setParam(k, null)});
  };
  rangeChip('budgetMin', L.chipCostMin, state.budgetMin);
  rangeChip('budgetMax', L.chipCostMax, state.budgetMax);
  rangeChip('benMin', L.chipPeopleMin, state.benMin);
  rangeChip('benMax', L.chipPeopleMax, state.benMax);
  rangeChip('from', L.listedFrom, state.from);
  rangeChip('to', L.listedUntil, state.to);

  const mainFacets = facets.filter((f) => !f.isMore);
  const moreFacets = facets.filter((f) => f.isMore);
  const moreActive =
    Boolean(state.budgetMin || state.budgetMax || state.benMin || state.benMax || state.from || state.to) || moreFacets.some((f) => (state.selected[f.key] ?? []).length > 0);
  const moreLabel = moreFacets.length ? L.moreWithFacets : L.moreNoFacets;

  const renderFacet = (f: FacetDef) => {
    const sel = state.selected[f.key] ?? [];
    const opts = f.hideEmpty ? f.options.filter((o) => o.count > 0 || sel.includes(o.value)) : f.options;
    return (
      <MultiSelector
        key={f.key}
        label={f.label}
        isLabelHidden
        placeholder={f.label}
        variant="secondary"
        size="sm"
        hasSearch={opts.length > 8}
        hasClear
        triggerDisplay="count"
        formatValue={(items) => (items.length ? `${f.label}: ${items.length === 1 ? items[0].label : fmt(L.nSelected, {n: items.length})}` : f.label)}
        options={opts.map((o) => ({value: o.value, label: `${o.label}${o.secondary ? ` · ${o.secondary}` : ''} (${o.count})`, disabled: o.count === 0 && !sel.includes(o.value)}))}
        value={sel}
        onChange={(vals) => setMulti(f.key, vals)}
        width={200}
        isDisabled={opts.length === 0}
      />
    );
  };

  return (
    <Card padding={4}>
      <VStack gap={3}>
        <HStack gap={3} wrap="wrap" vAlign="end">
          <TextInput
            label={L.searchLabel}
            isLabelHidden
            type="search"
            placeholder={L.searchPlaceholder}
            value={q}
            onChange={setQ}
            onEnter={() => setParam('q', q.trim())}
            startIcon="search"
            hasClear
            width={420}
          />
          <Button label={L.search} variant="primary" onClick={() => setParam('q', q.trim())} />
          <Selector label={L.sortBy} isLabelHidden options={Object.entries(sorts).map(([value, label]) => ({value, label}))} value={state.sort} onChange={(v) => setParam('sort', v === 'newest' ? null : v)} width={220} />
          {showView ? (
            <SegmentedControl label={L.view} value={state.view} onChange={(v) => setParam('view', v === 'grid' ? null : v)}>
              <SegmentedControlItem value="grid" label={L.cards} />
              <SegmentedControlItem value="list" label={L.table} />
              <SegmentedControlItem value="map" label={L.map} />
            </SegmentedControl>
          ) : null}
          {isPending ? <Spinner size="sm" label={L.updating} /> : null}
        </HStack>

        <MobileFold label={L.filters}>
          <VStack gap={3}>
        <HStack gap={2} wrap="wrap">
          {mainFacets.map(renderFacet)}
        </HStack>

        <Collapsible trigger={<Text weight="semibold" size="sm">{moreLabel}</Text>} defaultIsOpen={moreActive}>
          <VStack gap={3}>
            {moreFacets.length ? (
              <HStack gap={2} wrap="wrap">
                {moreFacets.map(renderFacet)}
              </HStack>
            ) : null}
            <Text type="supporting" size="xsm">
              {L.exact}
            </Text>
            <HStack gap={3} wrap="wrap" vAlign="end">
              <NumberInput label={L.minCost} value={state.budgetMin} onChange={(v) => setParam('budgetMin', v)} min={0} step={100000} isIntegerOnly hasClear width={170} size="sm" />
              <NumberInput label={L.maxCost} value={state.budgetMax} onChange={(v) => setParam('budgetMax', v)} min={0} step={100000} isIntegerOnly hasClear width={170} size="sm" />
              <NumberInput label={L.minPeople} value={state.benMin} onChange={(v) => setParam('benMin', v)} min={0} step={100} isIntegerOnly hasClear width={170} size="sm" />
              <NumberInput label={L.maxPeople} value={state.benMax} onChange={(v) => setParam('benMax', v)} min={0} step={100} isIntegerOnly hasClear width={170} size="sm" />
              <DateInput label={L.listedFrom} value={state.from as ISODateString | undefined} onChange={(v) => setParam('from', v)} hasClear width={190} format="date" />
              <DateInput label={L.listedUntil} value={state.to as ISODateString | undefined} onChange={(v) => setParam('to', v)} hasClear width={190} format="date" />
            </HStack>
          </VStack>
        </Collapsible>

          </VStack>
        </MobileFold>

        <Divider />
        <HStack gap={2} wrap="wrap" vAlign="center">
          <Text weight="semibold" hasTabularNumbers>
            {fmt(L.count, {total, all: totalAll})}
          </Text>
          {chips.map((c) => (
            <Token key={c.key} label={c.label} size="sm" color="teal" onRemove={c.remove} />
          ))}
          {chips.length > 0 ? <Button label={L.clearAll} variant="ghost" size="sm" onClick={() => startTransition(() => router.push(pathname, {scroll: false}))} /> : null}
        </HStack>
      </VStack>
    </Card>
  );
}
