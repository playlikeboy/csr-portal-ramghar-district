'use client';

import {MobileFold} from '@/components/ui/mobile-fold';
import {useEffect, useMemo, useRef, useState, useTransition} from 'react';
import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {MultiSelector} from '@astryxdesign/core/MultiSelector';
import {Selector} from '@astryxdesign/core/Selector';
import {TextInput} from '@astryxdesign/core/TextInput';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {DateInput} from '@astryxdesign/core/DateInput';
import {Token} from '@astryxdesign/core/Token';
import {Button} from '@astryxdesign/core/Button';
import {Text} from '@astryxdesign/core/Text';
import {Spinner} from '@astryxdesign/core/Spinner';

export interface FilterOption {
  value: string;
  label: string;
  count?: number;
}
export type FilterField =
  | {key: string; label: string; type: 'multi'; options: FilterOption[]; width?: number}
  | {key: string; label: string; type: 'select'; options: FilterOption[]; width?: number; placeholder?: string}
  | {key: string; label: string; type: 'text'; placeholder?: string; width?: number}
  | {key: string; label: string; type: 'number'; width?: number; placeholder?: string}
  | {key: string; label: string; type: 'date'; width?: number};

/**
 * URL-driven filter bar: every filter lives in the query string, so views are shareable,
 * bookmarkable and exportable. Changing any filter resets `page`.
 */
export function UrlFilters({fields, resultCount, resultLabel = 'results'}: {fields: FilterField[]; resultCount?: number; resultLabel?: string}) {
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
      if (value === null || value === '') p.delete(key);
      else p.set(key, value);
    });

  const listOf = (key: string) => (sp.get(key) ?? '').split(',').filter(Boolean);
  const label = (f: FilterField, v: string) => ('options' in f ? (f.options.find((o) => o.value === v)?.label ?? v) : v);

  const chips = useMemo(() => {
    const out: Array<{key: string; value: string; text: string}> = [];
    for (const f of fields) {
      const raw = sp.get(f.key);
      if (!raw) continue;
      if (f.type === 'multi') for (const v of raw.split(',').filter(Boolean)) out.push({key: f.key, value: v, text: `${f.label}: ${label(f, v)}`});
      else out.push({key: f.key, value: raw, text: `${f.label}: ${label(f, raw)}`});
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp, fields]);

  return (
    <MobileFold>
    <VStack gap={2}>
      <HStack gap={2} wrap="wrap" vAlign="end">
        {fields.map((f) => {
          switch (f.type) {
            case 'multi':
              return (
                <MultiSelector
                  key={f.key}
                  label={f.label}
                  size="sm"
                  width={f.width ?? 200}
                  hasClear
                  options={f.options.map((o) => ({value: o.value, label: o.count !== undefined ? `${o.label} (${o.count})` : o.label}))}
                  value={listOf(f.key)}
                  onChange={(v) => setKey(f.key, v.join(','))}
                />
              );
            case 'select':
              return (
                <Selector
                  key={f.key}
                  label={f.label}
                  size="sm"
                  width={f.width ?? 200}
                  hasClear
                  placeholder={f.placeholder ?? 'Any'}
                  options={f.options.map((o) => ({value: o.value, label: o.count !== undefined ? `${o.label} (${o.count})` : o.label}))}
                  value={sp.get(f.key) ?? null}
                  onChange={(v) => setKey(f.key, v)}
                />
              );
            case 'text':
              return <DebouncedText key={f.key} label={f.label} placeholder={f.placeholder} width={f.width} value={sp.get(f.key) ?? ''} onCommit={(v) => setKey(f.key, v.trim() || null)} />;
            case 'number':
              return (
                <NumberInput
                  key={f.key}
                  label={f.label}
                  size="sm"
                  width={f.width ?? 150}
                  hasClear
                  min={0}
                  placeholder={f.placeholder}
                  value={sp.get(f.key) ? Number(sp.get(f.key)) : null}
                  onChange={(v) => setKey(f.key, Number.isFinite(v) ? String(v) : null)}
                />
              );
            case 'date':
              return <DateInput key={f.key} label={f.label} size="sm" width={f.width ?? 170} hasClear value={(sp.get(f.key) ?? undefined) as never} onChange={(v) => setKey(f.key, v ?? null)} />;
          }
        })}
      </HStack>
      <HStack gap={1.5} wrap="wrap" vAlign="center">
        {isPending ? <Spinner size="sm" aria-label="Updating" /> : null}
        {resultCount !== undefined ? (
          <Text type="supporting" size="sm" hasTabularNumbers>
            {resultCount.toLocaleString('en-IN')} {resultLabel}
          </Text>
        ) : null}
        {chips.map((c) => (
          <Token
            key={`${c.key}:${c.value}`}
            size="sm"
            label={c.text}
            onRemove={() =>
              push((p) => {
                const f = fields.find((x) => x.key === c.key);
                if (f?.type === 'multi') {
                  const rest = (p.get(c.key) ?? '').split(',').filter((v) => v && v !== c.value);
                  if (rest.length) p.set(c.key, rest.join(','));
                  else p.delete(c.key);
                } else p.delete(c.key);
              })
            }
          />
        ))}
        {chips.length > 1 ? <Button size="sm" variant="ghost" label="Clear all filters" onClick={() => push((p) => fields.forEach((f) => p.delete(f.key)))} /> : null}
      </HStack>
    </VStack>
    </MobileFold>
  );
}

function DebouncedText({label, placeholder, width, value, onCommit}: {label: string; placeholder?: string; width?: number; value: string; onCommit: (v: string) => void}) {
  const [v, setV] = useState(value);
  const first = useRef(true);
  useEffect(() => setV(value), [value]);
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
  return <TextInput label={label} size="sm" width={width ?? 240} placeholder={placeholder} value={v} onChange={setV} hasClear startIcon="search" onEnter={() => onCommit(v)} />;
}
