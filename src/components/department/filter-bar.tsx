'use client';

import {useState, useTransition} from 'react';
import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {RiCloseLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {NumberField} from '@/components/base/number-field/number-field';
import {SearchField} from '@/components/base/search-field/search-field';
import {Select, SelectItem} from '@/components/base/select/select';
import {MobileFold} from '@/components/ui/mobile-fold';
import {MultiSelect} from '@/components/ui/multi-select';

export interface FilterOption {
  value: string;
  label: string;
}
export interface MultiFilterDef {
  key: string;
  label: string;
  options: FilterOption[];
}

/**
 * URL-driven filter bar: every filter lives in the query string, so views are shareable,
 * bookmarkable and survive refresh. Active filters show as removable chips.
 */
export function FilterBar({
  multi,
  sortOptions,
  hasBudget = true,
  resultLabel,
}: {
  multi: MultiFilterDef[];
  sortOptions?: FilterOption[];
  hasBudget?: boolean;
  resultLabel: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const urlQ = params.get('q') ?? '';
  const [prevUrlQ, setPrevUrlQ] = useState(urlQ);
  const [q, setQ] = useState(urlQ);

  if (urlQ !== prevUrlQ) {
    setPrevUrlQ(urlQ);
    setQ(urlQ);
  }

  const push = (mutate: (p: URLSearchParams) => void) => {
    const next = new URLSearchParams(params.toString());
    mutate(next);
    next.delete('page');
    const qs = next.toString();
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, {scroll: false}));
  };
  const setParam = (key: string, value: string | null) =>
    push((p) => {
      if (value === null || value === '') p.delete(key);
      else p.set(key, value);
    });
  const list = (key: string) => (params.get(key) ?? '').split(',').filter(Boolean);

  const chips: Array<{key: string; value?: string; label: string}> = [];
  for (const m of multi) {
    for (const v of list(m.key)) chips.push({key: m.key, value: v, label: `${m.label}: ${m.options.find((o) => o.value === v)?.label ?? v}`});
  }
  if (params.get('q')) chips.push({key: 'q', label: `Search: “${params.get('q')}”`});
  if (params.get('budgetMin')) chips.push({key: 'budgetMin', label: `Min ₹${Number(params.get('budgetMin')).toLocaleString('en-IN')}`});
  if (params.get('budgetMax')) chips.push({key: 'budgetMax', label: `Max ₹${Number(params.get('budgetMax')).toLocaleString('en-IN')}`});

  const minVal = params.get('budgetMin') ? Number(params.get('budgetMin')) : NaN;
  const maxVal = params.get('budgetMax') ? Number(params.get('budgetMax')) : NaN;

  return (
    <MobileFold>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end gap-2">
          <div className="w-full sm:w-72">
            <SearchField
              aria-label="Search proposals"
              placeholder="Search title, reference, village…"
              shape="rounded"
              value={q}
              onChange={setQ}
              onSubmit={(val) => setParam('q', val.trim() || null)}
              onClear={() => setParam('q', null)}
            />
          </div>
          {multi.map((m) => (
            <div key={m.key} className="w-full sm:w-48">
              <MultiSelect
                label={m.label}
                options={m.options}
                value={list(m.key)}
                onChange={(v) => setParam(m.key, v.join(',') || null)}
                hasSearch={m.options.length > 8}
              />
            </div>
          ))}
          {hasBudget ? (
            <>
              <div className="w-[calc(50%-0.25rem)] sm:w-36">
                <NumberField
                  aria-label="Minimum budget (₹)"
                  placeholder="Min ₹"
                  value={minVal}
                  minValue={0}
                  hideSteppers
                  onChange={(v) => setParam('budgetMin', Number.isFinite(v) ? String(v) : null)}
                />
              </div>
              <div className="w-[calc(50%-0.25rem)] sm:w-36">
                <NumberField
                  aria-label="Maximum budget (₹)"
                  placeholder="Max ₹"
                  value={maxVal}
                  minValue={0}
                  hideSteppers
                  onChange={(v) => setParam('budgetMax', Number.isFinite(v) ? String(v) : null)}
                />
              </div>
            </>
          ) : null}
          {sortOptions ? (
            <div className="w-full sm:w-44">
              <Select
                aria-label="Sort by"
                selectedKey={params.get('sort') ?? sortOptions[0].value}
                onSelectionChange={(k) => setParam('sort', k ? String(k) : null)}
              >
                {sortOptions.map((o) => (
                  <SelectItem key={o.value} id={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </Select>
            </div>
          ) : null}
          <Button variant="secondary" isLoading={isPending} onClick={() => setParam('q', q.trim() || null)}>
            Apply search
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-body-2-regular text-text-secondary tabular-nums">{resultLabel}</span>
          {chips.map((c) => (
            <button
              key={`${c.key}-${c.value ?? ''}`}
              type="button"
              onClick={() =>
                c.value
                  ? setParam(
                      c.key,
                      list(c.key)
                        .filter((x) => x !== c.value)
                        .join(',') || null,
                    )
                  : setParam(c.key, null)
              }
              className="inline-flex items-center gap-1 rounded-full border border-border-button-default bg-background-secondary-default px-2.5 py-0.5 text-caption-1-medium text-text-primary transition-colors hover:bg-background-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              <span>{c.label}</span>
              <RiCloseLine className="size-3.5 text-foreground-icon-secondary" aria-hidden />
            </button>
          ))}
          {chips.length > 0 ? (
            <Button
              variant="ghost"
              size="small"
              onClick={() => push((p) => [...p.keys()].forEach((k) => k !== 'tab' && p.delete(k)))}
            >
              Clear all filters
            </Button>
          ) : null}
        </div>
      </div>
    </MobileFold>
  );
}
