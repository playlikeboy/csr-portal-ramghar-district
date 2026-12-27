'use client';

import {useEffect, useMemo, useRef, useState, useTransition} from 'react';
import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {RiCloseLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {NumberField} from '@/components/base/number-field/number-field';
import {SearchField} from '@/components/base/search-field/search-field';
import {Select, SelectItem} from '@/components/base/select/select';
import {Spinner} from '@/components/base/spinner/spinner';
import {MobileFold} from '@/components/ui/mobile-fold';
import {MultiSelect} from '@/components/ui/multi-select';

export interface FilterOption {
  value: string;
  label: string;
  count?: number;
}
export type FilterField =
  | {key: string; label: string; type: 'multi'; options: FilterOption[]; width?: number}
  | {key: string; label: string; type: 'select'; options: FilterOption[]; width?: number; placeholder?: string; defaultValue?: string}
  | {key: string; label: string; type: 'text'; placeholder?: string; width?: number}
  | {key: string; label: string; type: 'number'; width?: number; placeholder?: string}
  | {key: string; label: string; type: 'date'; width?: number};

const CLEAR_KEY = '__all__';

/**
 * URL-driven filter bar: every filter lives in the query string, so views are shareable,
 * bookmarkable and exportable. Changing any filter resets `page`.
 */
export function UrlFilters({
  fields,
  resultCount,
  resultLabel = 'results',
}: {
  fields: FilterField[];
  resultCount?: number;
  resultLabel?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const push = (mutate: (p: URLSearchParams) => void) => {
    const p = new URLSearchParams(sp.toString());
    mutate(p);
    p.delete('page');
    const qs = p.toString();
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, {scroll: false}));
  };
  const setKey = (key: string, value: string | null) =>
    push((p) => {
      if (value === null || value === '' || value === CLEAR_KEY) p.delete(key);
      else p.set(key, value);
    });

  const listOf = (key: string) => (sp.get(key) ?? '').split(',').filter(Boolean);
  const label = (f: FilterField, v: string) => ('options' in f ? (f.options.find((o) => o.value === v)?.label ?? v) : v);

  const chips = useMemo(() => {
    const out: Array<{key: string; value: string; text: string}> = [];
    for (const f of fields) {
      const raw = sp.get(f.key);
      if (!raw) continue;
      if (f.type === 'select' && f.defaultValue && raw === f.defaultValue) continue;
      if (f.type === 'multi') {
        for (const v of raw.split(',').filter(Boolean)) out.push({key: f.key, value: v, text: `${f.label}: ${label(f, v)}`});
      } else {
        out.push({key: f.key, value: raw, text: `${f.label}: ${label(f, raw)}`});
      }
    }
    return out;
  }, [sp, fields]);

  return (
    <MobileFold>
      <div className="flex min-w-0 w-full flex-col gap-2.5">
        <div className="flex min-w-0 flex-wrap items-end gap-2">
          {fields.map((f) => {
            switch (f.type) {
              case 'multi':
                return (
                  <div key={f.key} className="w-full sm:w-48">
                    <MultiSelect
                      label={f.label}
                      options={f.options.map((o) => ({
                        value: o.value,
                        label: o.count !== undefined ? `${o.label} (${o.count})` : o.label,
                      }))}
                      value={listOf(f.key)}
                      onChange={(v) => setKey(f.key, v.join(','))}
                      hasSearch={f.options.length > 8}
                    />
                  </div>
                );
              case 'select':
                return (
                  <div key={f.key} className="w-full sm:w-48">
                    <Select
                      label={f.label}
                      size="sm"
                      placeholder={f.placeholder ?? 'Any'}
                      selectedKey={sp.get(f.key) ?? f.defaultValue ?? CLEAR_KEY}
                      onSelectionChange={(k) => setKey(f.key, k ? String(k) : null)}
                    >
                      {f.defaultValue ? null : <SelectItem id={CLEAR_KEY}>{f.placeholder ?? 'Any'}</SelectItem>}
                      {f.options.map((o) => (
                        <SelectItem key={o.value} id={o.value}>
                          {o.count !== undefined ? `${o.label} (${o.count})` : o.label}
                        </SelectItem>
                      ))}
                    </Select>
                  </div>
                );
              case 'text':
                return (
                  <DebouncedText
                    key={f.key}
                    label={f.label}
                    placeholder={f.placeholder}
                    value={sp.get(f.key) ?? ''}
                    onCommit={(v) => setKey(f.key, v.trim() || null)}
                  />
                );
              case 'number':
                return (
                  <div key={f.key} className="w-full sm:w-36">
                    <NumberField
                      label={f.label}
                      size="small"
                      minValue={0}
                      hideSteppers
                      placeholder={f.placeholder}
                      value={sp.get(f.key) ? Number(sp.get(f.key)) : NaN}
                      onChange={(v) => setKey(f.key, Number.isFinite(v) ? String(v) : null)}
                    />
                  </div>
                );
              case 'date':
                return (
                  <div key={f.key} className="w-full sm:w-44">
                    <Input
                      label={f.label}
                      type="date"
                      size="small"
                      value={sp.get(f.key) ?? ''}
                      onChange={(v) => setKey(f.key, v || null)}
                    />
                  </div>
                );
            }
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isPending ? <Spinner size="sm" aria-label="Updating" /> : null}
          {resultCount !== undefined ? (
            <span className="text-body-2-regular text-text-secondary tabular-nums">
              {resultCount.toLocaleString('en-IN')} {resultLabel}
            </span>
          ) : null}
          {chips.map((c) => (
            <button
              key={`${c.key}:${c.value}`}
              type="button"
              onClick={() =>
                push((p) => {
                  const f = fields.find((x) => x.key === c.key);
                  if (f?.type === 'multi') {
                    const rest = (p.get(c.key) ?? '').split(',').filter((v) => v && v !== c.value);
                    if (rest.length) p.set(c.key, rest.join(','));
                    else p.delete(c.key);
                  } else p.delete(c.key);
                })
              }
              className="inline-flex items-center gap-1 rounded-full border border-border-button-default bg-background-secondary-default px-2.5 py-0.5 text-caption-1-medium text-text-primary transition-colors hover:bg-background-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              <span>{c.text}</span>
              <RiCloseLine className="size-3.5 text-foreground-icon-secondary" aria-hidden />
            </button>
          ))}
          {chips.length > 1 ? (
            <Button variant="ghost" size="small" onClick={() => push((p) => fields.forEach((f) => p.delete(f.key)))}>
              Clear all filters
            </Button>
          ) : null}
        </div>
      </div>
    </MobileFold>
  );
}

function DebouncedText({
  label,
  placeholder,
  value,
  onCommit,
}: {
  label: string;
  placeholder?: string;
  value: string;
  onCommit: (v: string) => void;
}) {
  const [prevValue, setPrevValue] = useState(value);
  const [v, setV] = useState(value);
  const first = useRef(true);
  if (value !== prevValue) {
    setPrevValue(value);
    setV(value);
  }
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (v === value) return;
    const t = setTimeout(() => onCommit(v), 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v]);
  return (
    <div className="w-full sm:w-60">
      <SearchField
        label={label}
        size="small"
        shape="rounded"
        placeholder={placeholder}
        value={v}
        onChange={setV}
        onSubmit={() => onCommit(v)}
        onClear={() => onCommit('')}
      />
    </div>
  );
}
