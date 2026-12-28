'use client';

import {useState, useTransition} from 'react';
import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {RiCloseLine} from '@remixicon/react';
import {Accordion, AccordionItem} from '@/components/base/accordion/accordion';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {NumberField} from '@/components/base/number-field/number-field';
import {SearchField} from '@/components/base/search-field/search-field';
import {SegmentedControl, SegmentedControlItem} from '@/components/base/segmented-control/segmented-control';
import {Select, SelectItem} from '@/components/base/select/select';
import {Spinner} from '@/components/base/spinner/spinner';
import {MobileFold} from '@/components/ui/mobile-fold';
import {MultiSelect} from '@/components/ui/multi-select';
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
  isMore?: boolean;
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
 * URL-driven faceted filters built with pure BoardUI components.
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
  const pathname = usePathname() ?? '/projects';
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [q, setQ] = useState(state.q ?? '');
  const [urlQ, setUrlQ] = useState(state.q ?? '');
  if (urlQ !== (state.q ?? '')) {
    setUrlQ(state.q ?? '');
    setQ(state.q ?? '');
  }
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
      if (v === undefined || v === null || v === '' || Number.isNaN(v)) p.delete(k);
      else p.set(k, String(v));
    });
  const setMulti = (k: string, vals: string[]) => push((p) => (vals.length ? p.set(k, vals.join(',')) : p.delete(k)));

  const chips: Array<{key: string; label: string; remove: () => void}> = [];
  if (state.q) chips.push({key: 'q', label: fmt(L.chipSearch, {q: state.q}), remove: () => setParam('q', null)});
  for (const f of facets) {
    for (const v of state.selected[f.key] ?? []) {
      const opt = f.options.find((o) => o.value === v);
      chips.push({
        key: `${f.key}:${v}`,
        label: `${f.label}: ${opt?.label ?? v}`,
        remove: () => setMulti(f.key, (state.selected[f.key] ?? []).filter((x) => x !== v)),
      });
    }
  }
  const rangeChip = (k: string, label: string, val?: number | string) => {
    if (val !== undefined) {
      chips.push({
        key: k,
        label: `${label} ${typeof val === 'number' ? val.toLocaleString(locale === 'hi' ? 'hi-IN' : 'en-IN') : val}`,
        remove: () => setParam(k, null),
      });
    }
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
    Boolean(state.budgetMin || state.budgetMax || state.benMin || state.benMax || state.from || state.to) ||
    moreFacets.some((f) => (state.selected[f.key] ?? []).length > 0);
  const moreLabel = moreFacets.length ? L.moreWithFacets : L.moreNoFacets;

  const renderFacet = (f: FacetDef) => {
    const sel = state.selected[f.key] ?? [];
    const opts = f.hideEmpty ? f.options.filter((o) => o.count > 0 || sel.includes(o.value)) : f.options;
    return (
      <MultiSelect
        key={f.key}
        label={f.label}
        hasSearch={opts.length > 8}
        isDisabled={opts.length === 0}
        options={opts.map((o) => ({
          value: o.value,
          label: `${o.label}${o.secondary ? ` · ${o.secondary}` : ''} (${o.count})`,
          disabled: o.count === 0 && !sel.includes(o.value),
        }))}
        value={sel}
        onChange={(vals) => setMulti(f.key, vals)}
      />
    );
  };

  return (
    <div className="relative overflow-hidden rounded-none border border-border-button-default bg-background-primary-default shadow-2xs">
      {isPending ? (
        <div aria-hidden="true" className="absolute inset-x-0 top-0 z-20 h-[3px] overflow-hidden bg-portal-active/20">
          <div className="h-full w-2/5 animate-[bui-progress-sweep_1.1s_ease-in-out_infinite] bg-white" />
        </div>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-portal-panel-header px-5 py-2.5 text-portal-panel-header-text">
        <span className="text-body-medium font-semibold text-portal-panel-header-text">{L.filters}</span>
        <div className="flex items-center gap-2.5">
          {isPending ? (
            <span className="inline-flex items-center gap-1.5 text-caption-1-medium text-white/95">
              <Spinner size="xs" aria-hidden className="text-white" />
              <span>{L.updating}</span>
            </span>
          ) : null}
          <span className="text-caption-1-medium text-portal-panel-header-text/90 tabular-nums">
            {fmt(L.count, {total, all: totalAll})}
          </span>
        </div>
      </div>
      <div className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[240px] flex-1">
          <SearchField
            aria-label={L.searchLabel}
            placeholder={L.searchPlaceholder}
            value={q}
            onChange={setQ}
            onSubmit={() => setParam('q', q.trim())}
            onClear={() => setParam('q', null)}
            shape="rounded"
          />
        </div>
        <Button variant="primary" size="medium" onClick={() => setParam('q', q.trim())}>
          {L.search}
        </Button>
        <Select
          aria-label={L.sortBy}
          selectedKey={state.sort}
          onSelectionChange={(k) => {
            const val = String(k ?? 'newest');
            setParam('sort', val === 'newest' ? null : val);
          }}
          className="w-52"
        >
          {Object.entries(sorts).map(([value, label]) => (
            <SelectItem key={value} id={value}>
              {label}
            </SelectItem>
          ))}
        </Select>
        {showView ? (
          <SegmentedControl
            aria-label={L.view}
            selectedKeys={new Set([state.view])}
            onSelectionChange={(keys) => {
              const v = String([...keys][0] ?? 'grid');
              setParam('view', v === 'grid' ? null : v);
            }}
          >
            <SegmentedControlItem id="grid">{L.cards}</SegmentedControlItem>
            <SegmentedControlItem id="list">{L.table}</SegmentedControlItem>
            <SegmentedControlItem id="map">{L.map}</SegmentedControlItem>
          </SegmentedControl>
        ) : null}
        {isPending ? <Spinner size="sm" aria-label={L.updating} /> : null}
      </div>

      <MobileFold label={L.filters}>
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">{mainFacets.map(renderFacet)}</div>
          <Accordion variant="separated" defaultExpandedKeys={moreActive ? ['more'] : []}>
            <AccordionItem id="more" title={moreLabel}>
              <div className="flex flex-col gap-3 pt-1">
                {moreFacets.length ? <div className="flex flex-wrap gap-2">{moreFacets.map(renderFacet)}</div> : null}
                <p className="text-caption-1-regular text-text-tertiary">{L.exact}</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <NumberField
                    size="small"
                    label={L.minCost}
                    value={state.budgetMin}
                    onChange={(v) => setParam('budgetMin', Number.isFinite(v) ? v : null)}
                    minValue={0}
                    step={100000}
                  />
                  <NumberField
                    size="small"
                    label={L.maxCost}
                    value={state.budgetMax}
                    onChange={(v) => setParam('budgetMax', Number.isFinite(v) ? v : null)}
                    minValue={0}
                    step={100000}
                  />
                  <NumberField
                    size="small"
                    label={L.minPeople}
                    value={state.benMin}
                    onChange={(v) => setParam('benMin', Number.isFinite(v) ? v : null)}
                    minValue={0}
                    step={100}
                  />
                  <NumberField
                    size="small"
                    label={L.maxPeople}
                    value={state.benMax}
                    onChange={(v) => setParam('benMax', Number.isFinite(v) ? v : null)}
                    minValue={0}
                    step={100}
                  />
                  <Input
                    size="small"
                    type="date"
                    label={L.listedFrom}
                    value={state.from ?? ''}
                    onChange={(v) => setParam('from', v || null)}
                  />
                  <Input
                    size="small"
                    type="date"
                    label={L.listedUntil}
                    value={state.to ?? ''}
                    onChange={(v) => setParam('to', v || null)}
                  />
                </div>
              </div>
            </AccordionItem>
          </Accordion>
        </div>
      </MobileFold>

      <div className="flex flex-wrap items-center gap-2 border-t border-separator-border pt-3">
        <span className="text-body-medium font-semibold text-text-primary tabular-nums">
          {fmt(L.count, {total, all: totalAll})}
        </span>
        {chips.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={c.remove}
            className="inline-flex cursor-pointer items-center gap-1 rounded-none border border-border-button-default bg-portal-surface-tint px-2.5 py-1 text-caption-1-medium text-text-primary transition-colors hover:border-portal-active"
          >
            <span>{c.label}</span>
            <RiCloseLine className="size-3.5" aria-hidden />
          </button>
        ))}
        {chips.length > 0 ? (
          <Button
            variant="ghost"
            size="small"
            onClick={() => {
              const view = params.get('view');
              startTransition(() => router.push(view ? `${pathname}?view=${encodeURIComponent(view)}` : pathname, {scroll: false}));
            }}
          >
            {L.clearAll}
          </Button>
        ) : null}
      </div>
      </div>
    </div>
  );
}
