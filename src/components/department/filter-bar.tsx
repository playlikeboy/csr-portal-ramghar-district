'use client';

import {MobileFold} from '@/components/ui/mobile-fold';
import {useEffect, useState, useTransition} from 'react';
import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {TextInput} from '@astryxdesign/core/TextInput';
import {MultiSelector} from '@astryxdesign/core/MultiSelector';
import {Selector} from '@astryxdesign/core/Selector';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {Token} from '@astryxdesign/core/Token';
import {Button} from '@astryxdesign/core/Button';
import {Text} from '@astryxdesign/core/Text';
import {MagnifyingGlassIcon} from '@heroicons/react/24/outline';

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
  const [q, setQ] = useState(params.get('q') ?? '');

  useEffect(() => setQ(params.get('q') ?? ''), [params]);

  const push = (mutate: (p: URLSearchParams) => void) => {
    const next = new URLSearchParams(params.toString());
    mutate(next);
    next.delete('page');
    startTransition(() => router.push(`${pathname}?${next.toString()}`, {scroll: false}));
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

  return (
    <MobileFold>
    <VStack gap={3}>
      <HStack gap={2} wrap="wrap" vAlign="end">
        <TextInput
          label="Search"
          isLabelHidden
          placeholder="Search title, reference, village…"
          startIcon={MagnifyingGlassIcon}
          value={q}
          onChange={setQ}
          onEnter={() => setParam('q', q.trim() || null)}
          hasClear
          width={280}
        />
        {multi.map((m) => (
          <MultiSelector
            key={m.key}
            label={m.label}
            isLabelHidden
            placeholder={m.label}
            options={m.options}
            value={list(m.key)}
            onChange={(v) => setParam(m.key, v.join(',') || null)}
            hasSearch={m.options.length > 8}
            variant="secondary"
            formatValue={(items) => (items.length === 1 ? items[0].label : `${m.label} (${items.length})`)}
          />
        ))}
        {hasBudget ? (
          <>
            <NumberInput
              label="Minimum budget (₹)"
              isLabelHidden
              placeholder="Min ₹"
              value={params.get('budgetMin') ? Number(params.get('budgetMin')) : null}
              onChange={(v) => setParam('budgetMin', Number.isFinite(v) ? String(v) : null)}
              min={0}
              width={130}
              hasClear
            />
            <NumberInput
              label="Maximum budget (₹)"
              isLabelHidden
              placeholder="Max ₹"
              value={params.get('budgetMax') ? Number(params.get('budgetMax')) : null}
              onChange={(v) => setParam('budgetMax', Number.isFinite(v) ? String(v) : null)}
              min={0}
              width={130}
              hasClear
            />
          </>
        ) : null}
        {sortOptions ? (
          <Selector label="Sort by" isLabelHidden variant="secondary" options={sortOptions} value={params.get('sort') ?? sortOptions[0].value} onChange={(v) => setParam('sort', v)} />
        ) : null}
        <Button label="Apply search" variant="secondary" onClick={() => setParam('q', q.trim() || null)} isLoading={isPending} />
      </HStack>
      <HStack gap={1.5} wrap="wrap" vAlign="center">
        <Text type="supporting" size="sm">
          {resultLabel}
        </Text>
        {chips.map((c) => (
          <Token
            key={`${c.key}-${c.value ?? ''}`}
            label={c.label}
            size="sm"
            onRemove={() =>
              c.value
                ? setParam(
                    c.key,
                    list(c.key)
                      .filter((x) => x !== c.value)
                      .join(',') || null,
                  )
                : setParam(c.key, null)
            }
          />
        ))}
        {chips.length > 0 ? <Button label="Clear all filters" variant="ghost" size="sm" onClick={() => push((p) => [...p.keys()].forEach((k) => k !== 'tab' && p.delete(k)))} /> : null}
      </HStack>
    </VStack>
    </MobileFold>
  );
}
