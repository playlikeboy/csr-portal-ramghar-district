'use client';

import {MobileFold} from '@/components/ui/mobile-fold';
import {useState} from 'react';
import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {MultiSelector} from '@astryxdesign/core/MultiSelector';
import {Selector} from '@astryxdesign/core/Selector';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Token} from '@astryxdesign/core/Token';
import {Button} from '@astryxdesign/core/Button';
import {Text} from '@astryxdesign/core/Text';

export interface FacetOption {
  value: string;
  label: string;
  count?: number;
}
export interface FacetDef {
  key: string;
  label: string;
  options: FacetOption[];
  /** single = one value (Selector); multi (default) = comma-separated values (MultiSelector). */
  mode?: 'single' | 'multi';
}

/**
 * URL-driven filter bar: every filter lives in the query string, so filtered views are shareable,
 * bookmarkable and survive reloads. Active filters render as removable chips.
 */
export function FilterBar({facets, searchLabel = 'Search', resultCount}: {facets: FacetDef[]; searchLabel?: string; resultCount?: number}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');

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

  const active: Array<{key: string; value: string; label: string}> = [];
  for (const f of facets) {
    const raw = params.get(f.key);
    if (!raw) continue;
    for (const v of raw.split(',').filter(Boolean)) {
      active.push({key: f.key, value: v, label: `${f.label}: ${f.options.find((o) => o.value === v)?.label ?? v}`});
    }
  }
  const qParam = params.get('q');
  const withCount = (o: FacetOption) => ({value: o.value, label: o.count !== undefined ? `${o.label} (${o.count})` : o.label});

  return (
    <MobileFold>
    <VStack gap={2}>
      <HStack gap={2} wrap="wrap" vAlign="end">
        <TextInput
          label={searchLabel}
          type="search"
          startIcon="search"
          value={q}
          onChange={setQ}
          onEnter={() => push({q: q.trim() || null})}
          hasClear
          width={260}
          placeholder="Type and press Enter"
        />
        {facets.map((f) => {
          const current = (params.get(f.key) ?? '').split(',').filter(Boolean);
          return f.mode === 'single' ? (
            <Selector
              key={f.key}
              label={f.label}
              options={f.options.map(withCount)}
              value={current[0] ?? null}
              hasClear
              onChange={(v) => push({[f.key]: v})}
              width={200}
            />
          ) : (
            <MultiSelector
              key={f.key}
              label={f.label}
              options={f.options.map(withCount)}
              value={current}
              onChange={(v) => push({[f.key]: v.join(',') || null})}
              hasSearch={f.options.length > 8}
              width={220}
            />
          );
        })}
      </HStack>
      {active.length > 0 || qParam ? (
        <HStack gap={1} wrap="wrap" vAlign="center">
          {qParam ? <Token label={`Search: ${qParam}`} size="sm" onRemove={() => (setQ(''), push({q: null}))} /> : null}
          {active.map((a) => (
            <Token
              key={`${a.key}:${a.value}`}
              label={a.label}
              size="sm"
              color="teal"
              onRemove={() => {
                const rest = (params.get(a.key) ?? '').split(',').filter((x) => x && x !== a.value);
                push({[a.key]: rest.join(',') || null});
              }}
            />
          ))}
          <Button size="sm" variant="ghost" label="Clear all filters" onClick={() => (setQ(''), router.push(pathname))} />
          {resultCount !== undefined ? <Text type="supporting">{resultCount} matching</Text> : null}
        </HStack>
      ) : resultCount !== undefined ? (
        <Text type="supporting">{resultCount} records</Text>
      ) : null}
    </VStack>
    </MobileFold>
  );
}
