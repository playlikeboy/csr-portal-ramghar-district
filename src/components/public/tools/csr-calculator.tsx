'use client';

import {useId, useState} from 'react';
import {RiCheckLine, RiCloseLine, RiHandHeartLine} from '@remixicon/react';
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {NumberField} from '@/components/base/number-field/number-field';
import {Slider} from '@/components/base/slider/slider';
import {csrObligation, CSR_RULE, RUPEES_PER_CRORE, type CompanyFigures, type CsrTest} from '@/lib/csr-obligation';
import {formatDate, formatINRCompact} from '@/lib/format';
import type {Locale} from '@/lib/i18n/config';
import {cx} from '@/utils/cx';
import {TwoPercentGrid} from './two-percent-grid';

const COPY = {
  en: {
    company: 'Your company',
    unit: 'Amounts in ₹ crore',
    netWorth: 'Net worth',
    turnover: 'Turnover',
    profit: 'Profit before tax',
    years: ['Last year', '2 years ago', '3 years ago'],
    example: 'Fill an example',
    clear: 'Clear',
    start: 'Enter last year’s profit',
    needProfit: 'CSR applies. Enter the profit to see the amount.',
    due: 'Minimum CSR this year',
    applies: 'CSR applies',
    notApplies: 'CSR is not compulsory',
    tests: {netWorth: 'Net worth ₹500 Cr or more', turnover: 'Turnover ₹1,000 Cr or more', netProfit: 'Last year’s profit ₹5 Cr or more'},
    met: 'met',
    notMet: 'not met',
    average: 'Average',
    share: 'Your share for Ramgarh',
    facts: {committee: 'CSR committee', admin: 'Office costs, at most', study: 'Impact study'},
    yes: 'Needed',
    no: 'Not needed',
    studyYes: 'May be needed',
    talk: 'Plan it with the CSR Cell',
    projects: 'See projects',
    note: 'An estimate under Section 135, Companies Act 2013. Limits checked on',
    bill: 'A Bill in Parliament may raise the profit limit.',
    private: 'Your figures stay on this device.',
  },
  hi: {
    company: 'आपकी कंपनी',
    unit: 'राशि ₹ करोड़ में',
    netWorth: 'नेट वर्थ',
    turnover: 'टर्नओवर',
    profit: 'कर से पहले लाभ',
    years: ['पिछला वर्ष', '2 वर्ष पहले', '3 वर्ष पहले'],
    example: 'उदाहरण भरें',
    clear: 'हटाएँ',
    start: 'पिछले वर्ष का लाभ भरें',
    needProfit: 'CSR लागू है। राशि देखने के लिए लाभ भरें।',
    due: 'इस वर्ष न्यूनतम CSR',
    applies: 'CSR लागू है',
    notApplies: 'CSR अनिवार्य नहीं है',
    tests: {netWorth: 'नेट वर्थ ₹500 करोड़ या अधिक', turnover: 'टर्नओवर ₹1,000 करोड़ या अधिक', netProfit: 'पिछले वर्ष का लाभ ₹5 करोड़ या अधिक'},
    met: 'पूरा',
    notMet: 'पूरा नहीं',
    average: 'औसत',
    share: 'रामगढ़ के लिए आपका हिस्सा',
    facts: {committee: 'CSR समिति', admin: 'कार्यालय खर्च, अधिकतम', study: 'प्रभाव अध्ययन'},
    yes: 'ज़रूरी',
    no: 'ज़रूरी नहीं',
    studyYes: 'ज़रूरी हो सकता है',
    talk: 'CSR प्रकोष्ठ के साथ योजना बनाएँ',
    projects: 'परियोजनाएँ देखें',
    note: 'कंपनी अधिनियम 2013 की धारा 135 के अनुसार अनुमान। सीमाएँ जाँची गईं:',
    bill: 'संसद में एक विधेयक लाभ की सीमा बढ़ा सकता है।',
    private: 'आपके आँकड़े इसी डिवाइस पर रहते हैं।',
  },
} as const;

const EMPTY: CompanyFigures = {netWorth: null, turnover: null, profits: [null, null, null]};
const EXAMPLE: CompanyFigures = {netWorth: 620, turnover: 1400, profits: [86, 72, 64]};
const TESTS: readonly CsrTest[] = ['netWorth', 'turnover', 'netProfit'];
const DEFAULT_SHARE = 25;

const toField = (value: number | null): number => value ?? Number.NaN;
const fromField = (value: number): number | null => (Number.isNaN(value) ? null : value);

/** Three profit bars, oldest first, with the average drawn across them. Losses hang below the zero line. */
function ProfitBars({profits, average, labels, averageLabel}: {profits: CompanyFigures['profits']; average: number; labels: readonly string[]; averageLabel: string}) {
  const values = profits.map((p) => p ?? 0);
  const high = Math.max(0, ...values);
  const low = Math.min(0, ...values);
  const range = high - low || 1;
  const fromTop = (value: number): string => `${((high - value) / range) * 100}%`;
  const bars = values.map((value, i) => ({value, label: labels[i]})).reverse();
  return (
    <div aria-hidden="true" className="flex flex-col gap-2">
      <div className="relative grid h-28 grid-cols-3 gap-3">
        {bars.map(({value, label}) => {
          const isLoss = value < 0;
          const reach = isLoss ? low : high;
          return (
            <span key={label} className="relative">
              <span
                className={cx(
                  'absolute inset-x-0 transition-transform duration-500 ease-out motion-reduce:transition-none',
                  isLoss ? 'bottom-0 origin-top bg-white/35' : 'top-0 origin-bottom bg-portal-active',
                )}
                style={{[isLoss ? 'top' : 'bottom']: isLoss ? fromTop(0) : `${(-low / range) * 100}%`, transform: `scaleY(${reach === 0 ? 0 : value / reach})`}}
              />
            </span>
          );
        })}
        <span className="absolute inset-x-0 border-t border-white/30" style={{top: fromTop(0)}} />
        {average > 0 ? (
          <span className="absolute inset-x-0 border-t border-dashed border-white" style={{top: fromTop(average)}}>
            <span className="absolute end-0 top-1 bg-portal-navy px-1.5 py-0.5 text-caption-1-medium">
              {averageLabel} {formatINRCompact(average * RUPEES_PER_CRORE)}
            </span>
          </span>
        ) : null}
      </div>
      <div className="grid grid-cols-3 gap-3 text-center text-caption-1-regular text-portal-navy-foreground/80">
        {bars.map(({label}) => (
          <span key={label}>{label}</span>
        ))}
      </div>
    </div>
  );
}

export function CsrCalculator({locale, initialProfit, hasProjects}: {locale: Locale; initialProfit?: number; hasProjects: boolean}) {
  const c = COPY[locale === 'hi' ? 'hi' : 'en'];
  const [figures, setFigures] = useState<CompanyFigures>(() =>
    initialProfit ? {...EMPTY, profits: [initialProfit, initialProfit, initialProfit]} : EMPTY,
  );
  const [share, setShare] = useState(DEFAULT_SHARE);
  const profitGroupId = useId();
  const result = csrObligation(figures);
  const applies = result.testsMet.length > 0;
  const hasAny = figures.netWorth !== null || figures.turnover !== null || figures.profits.some((p) => p !== null);
  const isDue = (result.minimumSpend ?? 0) > 0;
  // Without last year's profit the third limit is still open, so there is no verdict yet.
  const isOpen = !applies && figures.profits[0] === null;
  const headline = isOpen ? c.start : applies && result.minimumSpend === null ? c.needProfit : null;

  const setProfit = (index: number, value: number) =>
    setFigures((f) => ({...f, profits: f.profits.map((p, i) => (i === index ? fromField(value) : p))}));

  return (
    <div className="grid grid-cols-1 border border-border-button-default bg-background-primary-default shadow-xs lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex min-w-0 flex-col gap-5 p-5 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-title-3-semibold text-text-primary">{c.company}</h2>
            <p className="text-caption-1-regular text-text-secondary">{c.unit}</p>
          </div>
          <Button variant="ghost" size="small" onClick={() => setFigures(hasAny ? EMPTY : EXAMPLE)}>
            {hasAny ? c.clear : c.example}
          </Button>
        </div>

        <div role="group" aria-labelledby={profitGroupId} className="flex flex-col gap-2">
          <span id={profitGroupId} className="text-body-medium text-text-primary">
            {c.profit}
          </span>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {c.years.map((year, i) => (
              <NumberField key={year} label={year} value={toField(figures.profits[i])} onChange={(v) => setProfit(i, v)} hideSteppers placeholder="0" formatOptions={{maximumFractionDigits: 2}} />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <NumberField label={c.netWorth} value={toField(figures.netWorth)} onChange={(v) => setFigures((f) => ({...f, netWorth: fromField(v)}))} minValue={0} hideSteppers placeholder="0" formatOptions={{maximumFractionDigits: 2}} />
          <NumberField label={c.turnover} value={toField(figures.turnover)} onChange={(v) => setFigures((f) => ({...f, turnover: fromField(v)}))} minValue={0} hideSteppers placeholder="0" formatOptions={{maximumFractionDigits: 2}} />
        </div>

        <ul className="flex flex-col gap-1.5">
          {TESTS.map((test) => {
            const isMet = result.testsMet.includes(test);
            const Icon = isMet ? RiCheckLine : RiCloseLine;
            return (
              <li key={test} className={cx('flex items-center gap-2 text-body-2-regular transition-colors', isMet ? 'text-text-primary' : 'text-text-tertiary')}>
                <span className={cx('inline-flex size-5 shrink-0 items-center justify-center transition-colors', isMet ? 'bg-portal-active text-portal-navy-foreground' : 'bg-background-tertiary-default')}>
                  <Icon className="size-3.5" aria-hidden="true" />
                </span>
                {c.tests[test]}
                <span className="sr-only">: {isMet ? c.met : c.notMet}</span>
              </li>
            );
          })}
        </ul>
        <p className="mt-auto text-caption-1-regular text-text-tertiary">{c.private}</p>
      </div>

      <div className="flex min-w-0 flex-col gap-6 bg-portal-navy p-5 text-portal-navy-foreground sm:p-7">
        <div aria-live="polite" className="flex min-h-24 flex-col gap-1">
          {headline ? (
            <p className="text-title-3-semibold">{headline}</p>
          ) : (
            <>
              <p className="text-body-2-medium text-portal-navy-foreground/85">{applies ? c.due : c.notApplies}</p>
              <p className="font-mono text-[clamp(2.25rem,1.6rem+3vw,3.75rem)] leading-none font-semibold tabular-nums">{formatINRCompact(result.minimumSpend ?? 0)}</p>
            </>
          )}
        </div>

        {result.averageProfit !== null ? <ProfitBars profits={figures.profits} average={result.averageProfit} labels={c.years} averageLabel={c.average} /> : <TwoPercentGrid locale={locale} />}

        {isDue ? (
          <>
            <dl className="grid grid-cols-1 gap-px bg-white/15 sm:grid-cols-3">
              {[
                [c.facts.committee, result.needsCommittee ? c.yes : c.no],
                [c.facts.admin, formatINRCompact(result.adminCap)],
                [c.facts.study, result.mayNeedImpactStudy ? c.studyYes : c.no],
              ].map(([term, value]) => (
                <div key={term} className="flex flex-col gap-0.5 bg-portal-navy py-2 sm:px-3 sm:first:ps-0">
                  <dt className="text-caption-1-regular text-portal-navy-foreground/75">{term}</dt>
                  <dd className="text-body-2-medium">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-col gap-3 bg-background-primary-default p-4 text-text-primary">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-body-medium">{c.share}</span>
                <output className="font-mono text-title-2-semibold text-portal-kpi-accent tabular-nums">{formatINRCompact(((result.minimumSpend ?? 0) * share) / 100)}</output>
              </div>
              <Slider thumbLabel={c.share} minValue={5} maxValue={100} step={5} value={share} onChange={setShare} showTooltip={false} />
              <div className="flex flex-wrap gap-2">
                <ButtonLink href="/contact?topic=PARTNERSHIP" variant="primary" size="small" leadingIcon={RiHandHeartLine}>
                  {c.talk}
                </ButtonLink>
                {hasProjects ? (
                  <ButtonLink href="/projects" variant="secondary" size="small">
                    {c.projects}
                  </ButtonLink>
                ) : null}
              </div>
            </div>
          </>
        ) : null}

        <p className="mt-auto text-caption-1-regular text-portal-navy-foreground/75">
          {c.note} {formatDate(`${CSR_RULE.checkedOn}T00:00:00+05:30`)}. {c.bill}
        </p>
      </div>
    </div>
  );
}
