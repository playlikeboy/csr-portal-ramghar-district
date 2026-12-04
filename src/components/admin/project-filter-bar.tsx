'use client';

import {MobileFold} from '@/components/ui/mobile-fold';
import {useEffect, useState, useTransition} from 'react';
import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {TextInput} from '@astryxdesign/core/TextInput';
import {MultiSelector} from '@astryxdesign/core/MultiSelector';
import {Selector} from '@astryxdesign/core/Selector';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {DateInput} from '@astryxdesign/core/DateInput';
import {Button} from '@astryxdesign/core/Button';
import {Collapsible} from '@astryxdesign/core/Collapsible';
import {Grid} from '@astryxdesign/core/Grid';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {MagnifyingGlassIcon} from '@heroicons/react/24/outline';

type ISODate = `${number}${number}${number}${number}-${number}${number}-${number}${number}`;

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

/**
 * Deep, URL-driven project filters. Every change rewrites the query string, so any view is shareable
 * and bookmarkable. Facet option labels show live counts under the other active filters.
 */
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
  const pathname = usePathname();
  const sp = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [q, setQ] = useState(sp.get('q') ?? '');

  useEffect(() => setQ(sp.get('q') ?? ''), [sp]);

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
    // keep selected values visible even when their count drops to zero
    const merged = [...opts, ...selected.filter((s) => !opts.some((o) => o.value === s)).map((s) => ({value: s, label: s, count: 0}))];
    return (
      <MultiSelector
        key={key}
        label={label}
        options={merged.map((o) => ({value: o.value, label: `${o.label} (${o.count})`}))}
        value={selected}
        onChange={(v) => push({[key]: v})}
        hasSearch={merged.length > 6}
        hasClear
        triggerDisplay="count"
        placeholder="Any"
        size="sm"
      />
    );
  };

  const numParam = (k: string) => {
    const v = sp.get(k);
    return v === null || v === '' ? null : Number(v);
  };
  const activeCount = [...sp.keys()].filter((k) => !['page', 'pageSize', 'sort', 'view'].includes(k)).length;

  return (
    <VStack gap={3}>
      <HStack gap={2} vAlign="end" wrap="wrap">
        <TextInput
          label="Search projects"
          isLabelHidden
          type="search"
          startIcon={MagnifyingGlassIcon}
          placeholder={searchPlaceholder}
          value={q}
          onChange={setQ}
          onEnter={() => push({q: q.trim()})}
          hasClear
          width={360}
        />
        <Button label="Search" onClick={() => push({q: q.trim()})} isLoading={isPending} />
        <Selector label="Sort by" isLabelHidden options={Object.entries(sorts).map(([value, label]) => ({value, label}))} value={sp.get('sort') ?? 'updated'} onChange={(v) => push({sort: v === 'updated' ? null : v})} size="md" variant="secondary" />
        {activeCount > 0 ? <Button label={`Clear all filters (${activeCount})`} variant="ghost" onClick={() => startTransition(() => router.push(pathname, {scroll: false}))} /> : null}
      </HStack>
      <MobileFold label="Filters">
        <VStack gap={3}>
      <Grid columns={{minWidth: 180, repeat: 'fill'}} gap={2}>
        {multi('sector', 'Sector')}
        {multi('block', 'Block')}
        {multi('panchayat', 'Panchayat')}
        {multi('department', 'Department')}
        {multi('status', 'Status')}
        {multi('readiness', 'Readiness')}
      </Grid>
      <Collapsible trigger={<Text weight="semibold" size="sm">More filters — budget, beneficiaries, dates</Text>} defaultIsOpen={Boolean(sp.get('budgetMin') || sp.get('budgetMax') || sp.get('benMin') || sp.get('benMax') || sp.get('from') || sp.get('to'))}>
        <Grid columns={{minWidth: 180, repeat: 'fill'}} gap={2}>
          {hide.includes('budget') ? null : (
            <>
              <NumberInput label="Min budget (₹ lakh)" size="sm" min={0} value={numParam('budgetMin') !== null ? numParam('budgetMin')! / 1e5 : null} onChange={(v) => push({budgetMin: v !== null && Number.isFinite(v) ? Math.round(v * 1e5) : null})} hasClear />
              <NumberInput label="Max budget (₹ lakh)" size="sm" min={0} value={numParam('budgetMax') !== null ? numParam('budgetMax')! / 1e5 : null} onChange={(v) => push({budgetMax: v !== null && Number.isFinite(v) ? Math.round(v * 1e5) : null})} hasClear />
            </>
          )}
          {hide.includes('beneficiaries') ? null : (
            <>
              <NumberInput label="Min beneficiaries" size="sm" min={0} isIntegerOnly value={numParam('benMin')} onChange={(v) => push({benMin: v !== null && Number.isFinite(v) ? v : null})} hasClear />
              <NumberInput label="Max beneficiaries" size="sm" min={0} isIntegerOnly value={numParam('benMax')} onChange={(v) => push({benMax: v !== null && Number.isFinite(v) ? v : null})} hasClear />
            </>
          )}
          {hide.includes('dates') ? null : (
            <>
              <DateInput label="Created from" value={(sp.get('from') ?? undefined) as ISODate | undefined} onChange={(v) => push({from: v ?? null})} />
              <DateInput label="Created to" value={(sp.get('to') ?? undefined) as ISODate | undefined} onChange={(v) => push({to: v ?? null})} />
            </>
          )}
          {hide.includes('demo') ? null : (
            <Selector
              label="Record type"
              size="sm"
              options={[
                {value: 'all', label: 'All records'},
                {value: 'exclude', label: 'Exclude demo records'},
                {value: 'only', label: 'Demo records only'},
              ]}
              value={sp.get('demo') ?? 'all'}
              onChange={(v) => push({demo: v === 'all' ? null : v})}
            />
          )}
        </Grid>
      </Collapsible>
        </VStack>
      </MobileFold>
    </VStack>
  );
}
