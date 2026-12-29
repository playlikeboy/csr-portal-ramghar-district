'use client';

import {useMemo, useState} from 'react';
import {
  RiExternalLinkLine,
  RiGovernmentLine,
  RiGraduationCapLine,
  RiHandCoinLine,
  RiHeartPulseLine,
  RiHome4Line,
  RiPlantLine,
  RiSunLine,
  RiToolsLine,
  RiWomenLine,
  type RemixiconComponentType,
} from '@remixicon/react';
import {ButtonLink} from '@/components/base/buttons/button';
import {SearchField} from '@/components/base/search-field/search-field';
import {EmptyStateCard, ToneChip} from '@/components/ui/common';
import {ListPagination, usePagedList} from '@/components/ui/list-pagination';
import {SCHEME_CATEGORIES, SCHEME_CATEGORY_LABELS, SCHEME_LEVEL_LABELS, type GovScheme, type SchemeCategory} from '@/lib/gov-schemes';
import {cx} from '@/utils/cx';

const ICONS: Record<SchemeCategory, RemixiconComponentType> = {
  WOMEN: RiWomenLine,
  HEALTH: RiHeartPulseLine,
  FARMING: RiPlantLine,
  EDUCATION: RiGraduationCapLine,
  HOUSING: RiHome4Line,
  WORK: RiToolsLine,
  PENSION: RiHandCoinLine,
  ENERGY: RiSunLine,
  OTHER: RiGovernmentLine,
};

const COPY = {
  en: {
    search: 'Search schemes',
    filter: 'Filter by type',
    all: 'All',
    who: 'Who can apply',
    how: 'How to apply',
    site: 'Official website',
    siteFor: (name: string) => `Official website of ${name} (opens in a new tab)`,
    count: (n: number) => `${n} ${n === 1 ? 'scheme' : 'schemes'}`,
    noneTitle: 'No scheme matches',
    noneText: 'Try another word or type.',
  },
  hi: {
    search: 'योजना खोजें',
    filter: 'प्रकार से छाँटें',
    all: 'सभी',
    who: 'कौन आवेदन कर सकता है',
    how: 'आवेदन कैसे करें',
    site: 'आधिकारिक वेबसाइट',
    siteFor: (name: string) => `${name} की आधिकारिक वेबसाइट (नई टैब में खुलेगी)`,
    count: (n: number) => `${n} योजनाएँ`,
    noneTitle: 'कोई योजना नहीं मिली',
    noneText: 'दूसरा शब्द या प्रकार चुनें।',
  },
};

const PAGE_SIZE = 12;

export function SchemeBoard({schemes, isHi}: {schemes: GovScheme[]; isHi: boolean}) {
  const c = isHi ? COPY.hi : COPY.en;
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<SchemeCategory | 'ALL'>('ALL');

  const present = useMemo(() => SCHEME_CATEGORIES.filter((key) => schemes.some((s) => s.category === key)), [schemes]);
  const shown = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return schemes.filter((s) => {
      if (category !== 'ALL' && s.category !== category) return false;
      const haystack = [s.nameEn, s.nameHi, s.benefitEn, s.benefitHi, s.whoEn, s.whoHi].join(' ').toLowerCase();
      return words.every((word) => haystack.includes(word));
    });
  }, [schemes, query, category]);
  const paged = usePagedList(shown, PAGE_SIZE);

  const pill = (key: SchemeCategory | 'ALL', label: string) => (
    <button
      key={key}
      type="button"
      aria-pressed={category === key}
      onClick={() => setCategory(key)}
      className={cx(
        'min-h-9 cursor-pointer border px-3 py-1.5 text-caption-1-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
        category === key
          ? 'border-portal-active bg-portal-active text-portal-navy-foreground'
          : 'border-border-button-default bg-background-primary-default text-text-secondary hover:border-portal-active hover:text-text-primary',
      )}
    >
      {label}
    </button>
  );

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div className="flex min-w-0 flex-col gap-3">
        <SearchField aria-label={c.search} placeholder={c.search} value={query} onChange={setQuery} onClear={() => setQuery('')} className="w-full min-w-0 sm:max-w-md" />
        {present.length > 1 ? (
          <div role="group" aria-label={c.filter} className="flex flex-wrap gap-2">
            {pill('ALL', c.all)}
            {present.map((key) => pill(key, isHi ? SCHEME_CATEGORY_LABELS[key].hi : SCHEME_CATEGORY_LABELS[key].en))}
          </div>
        ) : null}
      </div>

      <p role="status" className="sr-only">
        {shown.length === 0 ? c.noneTitle : c.count(shown.length)}
      </p>
      {shown.length === 0 ? (
        <EmptyStateCard title={c.noneTitle} description={c.noneText} illustration="growth" />
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {paged.items.map((s) => (
            <SchemeCard key={s.id} scheme={s} isHi={isHi} />
          ))}
        </ul>
      )}
      <ListPagination page={paged.page} totalPages={paged.totalPages} total={paged.total} pageSize={paged.pageSize} onChange={paged.setPage} isHi={isHi} />
    </div>
  );
}

function SchemeCard({scheme: s, isHi}: {scheme: GovScheme; isHi: boolean}) {
  const c = isHi ? COPY.hi : COPY.en;
  const Icon = ICONS[s.category];
  const name = (isHi && s.nameHi) || s.nameEn;
  const apply = (isHi && s.applyHi) || s.applyEn;
  return (
    <li className="group flex min-w-0 flex-col gap-4 border border-t-2 border-border-button-default border-t-portal-panel-header bg-background-primary-default p-4 shadow-2xs transition-[border-color,box-shadow] duration-200 hover:border-portal-active hover:shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="inline-flex size-11 shrink-0 items-center justify-center bg-portal-surface-tint text-portal-active">
          <Icon className="size-6" aria-hidden />
        </span>
        <ToneChip label={isHi ? SCHEME_LEVEL_LABELS[s.level].hi : SCHEME_LEVEL_LABELS[s.level].en} />
      </div>
      <div className="flex flex-col gap-1.5">
        <h2 className="text-body-semibold break-words text-text-primary">{name}</h2>
        <p className="text-headline-medium break-words text-portal-kpi-accent">{(isHi && s.benefitHi) || s.benefitEn}</p>
      </div>
      <dl className="flex flex-1 flex-col gap-2.5 border-t border-separator-border pt-3">
        <div>
          <dt className="text-caption-1-semibold text-text-tertiary">{c.who}</dt>
          <dd className="text-body-2-regular break-words text-text-primary">{(isHi && s.whoHi) || s.whoEn}</dd>
        </div>
        {apply ? (
          <div>
            <dt className="text-caption-1-semibold text-text-tertiary">{c.how}</dt>
            <dd className="text-body-2-regular break-words text-text-primary">{apply}</dd>
          </div>
        ) : null}
      </dl>
      {s.link ? (
        <div>
          <ButtonLink href={s.link} target="_blank" rel="noopener noreferrer" variant="secondary" size="small" trailingIcon={RiExternalLinkLine} aria-label={c.siteFor(name)}>
            {c.site}
          </ButtonLink>
        </div>
      ) : null}
    </li>
  );
}
