'use client';

import {useState} from 'react';
import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {RiCloseLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {SearchField} from '@/components/base/search-field/search-field';
import {Select, SelectItem} from '@/components/base/select/select';
import {MobileFold} from '@/components/ui/mobile-fold';
import {MultiSelect} from '@/components/ui/multi-select';

export interface FacetOption {
  value: string;
  label: string;
  count?: number;
}
export interface FacetDef {
  key: string;
  label: string;
  options: FacetOption[];
  /** single = one value (Select); multi (default) = comma-separated values (MultiSelect). */
  mode?: 'single' | 'multi';
}

const ALL_KEY = '__all__';

/**
 * URL-driven filter bar: every filter lives in the query string, so filtered views are shareable,
 * bookmarkable and survive reloads. Active filters render as removable chips.
 */
export function FilterBar({
  facets,
  searchLabel = 'Search',
  resultCount,
}: {
  facets: FacetDef[];
  searchLabel?: string;
  resultCount?: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');

  const push = (mutate: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(mutate)) {
      if (v === null || v === '' || v === ALL_KEY) next.delete(k);
      else next.set(k, v);
    }
    next.delete('page');
    const s = next.toString();
    router.push(s ? `${pathname}?${s}` : pathname);
  };

  const active: Array<{key: string; value: string; label: string}> = [];
  for (const f of facets) {
    const raw = params.get(f.key);
    if (!raw) continue;
    for (const v of raw.split(',').filter(Boolean)) {
      active.push({key: f.key, value: v, label: `${f.label}: ${f.options.find((o) => o.value === v)?.label ?? v}`});
    }
  }
  const qParam = params.get('q');
  const withCount = (o: FacetOption) => ({
    value: o.value,
    label: o.count !== undefined ? `${o.label} (${o.count})` : o.label,
  });

  return (
    <MobileFold>
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-end gap-2">
          <div className="w-full sm:w-64">
            <SearchField
              label={searchLabel}
              shape="rounded"
              value={q}
              onChange={setQ}
              onSubmit={(val) => push({q: val.trim() || null})}
              onClear={() => {
                setQ('');
                push({q: null});
              }}
              placeholder="Type and press Enter"
            />
          </div>
          {facets.map((f) => {
            const current = (params.get(f.key) ?? '').split(',').filter(Boolean);
            return f.mode === 'single' ? (
              <div key={f.key} className="w-48">
                <Select
                  label={f.label}
                  selectedKey={current[0] ?? ALL_KEY}
                  onSelectionChange={(k) => push({[f.key]: k ? String(k) : null})}
                >
                  <SelectItem id={ALL_KEY}>All</SelectItem>
                  {f.options.map((o) => (
                    <SelectItem key={o.value} id={o.value}>
                      {o.count !== undefined ? `${o.label} (${o.count})` : o.label}
                    </SelectItem>
                  ))}
                </Select>
              </div>
            ) : (
              <div key={f.key} className="w-52">
                <MultiSelect
                  label={f.label}
                  options={f.options.map(withCount)}
                  value={current}
                  onChange={(v) => push({[f.key]: v.join(',') || null})}
                  hasSearch={f.options.length > 8}
                />
              </div>
            );
          })}
        </div>
        {active.length > 0 || qParam ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {qParam ? (
              <button
                type="button"
                onClick={() => {
                  setQ('');
                  push({q: null});
                }}
                className="inline-flex items-center gap-1 rounded-full border border-border-button-default bg-background-secondary-default px-2.5 py-0.5 text-caption-1-medium text-text-primary transition-colors hover:bg-background-secondary-hover"
              >
                <span>Search: {qParam}</span>
                <RiCloseLine className="size-3.5 text-foreground-icon-secondary" aria-hidden />
              </button>
            ) : null}
            {active.map((a) => (
              <button
                key={`${a.key}:${a.value}`}
                type="button"
                onClick={() => {
                  const rest = (params.get(a.key) ?? '').split(',').filter((x) => x && x !== a.value);
                  push({[a.key]: rest.join(',') || null});
                }}
                className="inline-flex items-center gap-1 rounded-full border border-border-button-default bg-background-secondary-default px-2.5 py-0.5 text-caption-1-medium text-text-primary transition-colors hover:bg-background-secondary-hover"
              >
                <span>{a.label}</span>
                <RiCloseLine className="size-3.5 text-foreground-icon-secondary" aria-hidden />
              </button>
            ))}
            <Button
              size="small"
              variant="ghost"
              onClick={() => {
                setQ('');
                router.push(pathname);
              }}
            >
              Clear all filters
            </Button>
            {resultCount !== undefined ? (
              <span className="text-body-2-regular text-text-secondary tabular-nums">{resultCount} matching</span>
            ) : null}
          </div>
        ) : resultCount !== undefined ? (
          <span className="text-body-2-regular text-text-secondary tabular-nums">{resultCount} records</span>
        ) : null}
      </div>
    </MobileFold>
  );
}
