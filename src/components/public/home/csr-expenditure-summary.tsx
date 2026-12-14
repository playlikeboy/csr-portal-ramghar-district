'use client';

import Link from 'next/link';
import {
  RiArrowRightLine,
  RiBuilding2Line,
  RiCheckboxCircleLine,
  RiFileChartLine,
  RiFundsLine,
  RiGroupLine,
  RiHandCoinLine,
  RiMapPin2Line,
  RiVerifiedBadgeLine,
} from '@remixicon/react';
import {ButtonLink} from '@/components/base/buttons/button';
import {Chip} from '@/components/base/badges/chip';
import {Tab, TabList, TabPanel, Tabs} from '@/components/base/tabs/tabs';
import {ProgressBar} from '@/components/ui/progress';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {SurfaceCard} from '@/components/ui/common';
import {formatINRCompact, formatNumber} from '@/lib/format';
import type {Locale} from '@/lib/i18n/config';
import type {Dict} from '@/lib/i18n/dictionaries';
import type {PublicProjectRow, getPublicStats} from '@/server/services/public';

type HomeStats = Awaited<ReturnType<typeof getPublicStats>>;

interface SummaryRow {
  key: string;
  label: string;
  secondary?: string;
  href: string;
  projects: number;
  ongoing: number;
  completed: number;
  estimated: number;
  commit: number;
  released: number;
  reported: number;
  verified: number;
  beneficiaries: number;
}

const COPY = {
  en: {
    eyebrow: 'CSR EXPENDITURE : SUMMARY',
    title: 'District CSR Expenditure & Portfolio Summary',
    subtitle:
      'At-a-glance snapshot of publicly listed CSR projects across Ramgarh — grouped by financial year, development sector, and block. Financial stages are tracked separately and never summed together.',
    impactCta: 'Full impact dashboard',
    reportsCta: 'Reports & exports',
    demoNote: 'Illustrative demo figures included; not an official Government of Jharkhand financial statement.',
    kpis: {
      projects: 'Listed CSR Projects',
      projectsHint: '{open} open · {ongoing} ongoing · {done} completed',
      committed: 'CSR Funds Committed',
      committedHint: 'Recorded in signed partnership agreements',
      released: 'Funds Released',
      releasedHint: 'Disbursed to implementing agencies',
      verified: 'Verified Expenditure',
      verifiedHint: 'Checked against bills & site proof ({reported} reported)',
    },
    pills: {
      partners: 'Verified partner orgs',
      beneficiaries: 'Target beneficiaries',
      outlay: 'Estimated project outlay',
    },
    verifiedShare: 'Share of reported expenditure verified by district checks',
    tabs: {
      aria: 'CSR Expenditure summary breakdowns',
      fy: 'By Financial Year',
      sector: 'By Development Sector',
      block: 'By Block',
    },
    cols: {
      fy: 'Financial Year',
      sector: 'Development Sector',
      block: 'Block',
      projects: 'Projects',
      ongoing: 'Ongoing',
      completed: 'Done',
      estimated: 'Est. Outlay',
      commit: 'CSR Committed',
      released: 'Released',
      reported: 'Reported',
      verified: 'Verified Exp.',
      beneficiaries: 'Beneficiaries',
    },
    fyNotRecorded: 'Current / Unspecified',
    empty: 'No publicly listed projects available in this breakdown yet.',
  },
  hi: {
    eyebrow: 'CSR व्यय : सारांश',
    title: 'ज़िला CSR व्यय और परियोजना सारांश',
    subtitle:
      'रामगढ़ की सार्वजनिक रूप से सूचीबद्ध CSR परियोजनाओं का त्वरित सारांश — वित्तीय वर्ष, विकास क्षेत्र और प्रखंड के अनुसार। वित्तीय चरणों को अलग रखा जाता है और कभी जोड़ा नहीं जाता।',
    impactCta: 'पूरा प्रभाव डैशबोर्ड',
    reportsCta: 'रिपोर्ट और डाउनलोड',
    demoNote: 'इसमें उदाहरण के लिए डेमो आँकड़े शामिल हैं; यह झारखंड सरकार का आधिकारिक वित्तीय विवरण नहीं है।',
    kpis: {
      projects: 'सूचीबद्ध CSR परियोजनाएँ',
      projectsHint: '{open} खुली · {ongoing} जारी · {done} पूरी',
      committed: 'प्रतिबद्ध CSR राशि',
      committedHint: 'हस्ताक्षरित साझेदारी समझौतों में दर्ज',
      released: 'जारी की गई राशि',
      releasedHint: 'कार्यान्वयन एजेंसियों को भुगतान की गई',
      verified: 'सत्यापित व्यय',
      verifiedHint: 'बिल और स्थल प्रमाण से जाँचा गया ({reported} रिपोर्ट)',
    },
    pills: {
      partners: 'सत्यापित साझेदार संस्थाएँ',
      beneficiaries: 'लक्षित लाभार्थी',
      outlay: 'अनुमानित परियोजना लागत',
    },
    verifiedShare: 'रिपोर्ट किए गए खर्च में से ज़िला जाँच द्वारा सत्यापित हिस्सा',
    tabs: {
      aria: 'CSR व्यय सारांश विभाजन',
      fy: 'वित्तीय वर्ष अनुसार',
      sector: 'विकास क्षेत्र अनुसार',
      block: 'प्रखंड अनुसार',
    },
    cols: {
      fy: 'वित्तीय वर्ष',
      sector: 'विकास क्षेत्र',
      block: 'प्रखंड',
      projects: 'परियोजनाएँ',
      ongoing: 'जारी',
      completed: 'पूरी',
      estimated: 'अनुमानित लागत',
      commit: 'CSR वादा',
      released: 'जारी',
      reported: 'रिपोर्ट खर्च',
      verified: 'सत्यापित व्यय',
      beneficiaries: 'लाभार्थी',
    },
    fyNotRecorded: 'वर्तमान / अनिर्दिष्ट',
    empty: 'इस श्रेणी में अभी कोई सार्वजनिक परियोजना उपलब्ध नहीं है।',
  },
} as const;

function aggregateRows(
  rows: PublicProjectRow[],
  keyOf: (r: PublicProjectRow) => string,
  metaOf: (key: string, group: PublicProjectRow[]) => {label: string; secondary?: string; href: string},
): SummaryRow[] {
  const map = new Map<string, PublicProjectRow[]>();
  for (const r of rows) {
    const k = keyOf(r);
    const arr = map.get(k) ?? [];
    arr.push(r);
    map.set(k, arr);
  }
  return Array.from(map.entries()).map(([key, list]) => {
    const meta = metaOf(key, list);
    return {
      key,
      label: meta.label,
      secondary: meta.secondary,
      href: meta.href,
      projects: list.length,
      ongoing: list.filter((r) => r.schedule === 'ON_TRACK' || r.schedule === 'DELAYED').length,
      completed: list.filter((r) => r.schedule === 'COMPLETED').length,
      estimated: list.reduce((s, r) => s + r.estimatedBudget, 0),
      commit: list.reduce((s, r) => s + r.fin.commit, 0),
      released: list.reduce((s, r) => s + r.fin.released, 0),
      reported: list.reduce((s, r) => s + r.fin.reported, 0),
      verified: list.reduce((s, r) => s + r.fin.verified, 0),
      beneficiaries: list.reduce((s, r) => s + (r.targetBeneficiaries ?? 0), 0),
    };
  });
}

/**
 * CSR Expenditure : Summary section modeled on the National CSR Portal (csr.gov.in),
 * strictly preserving separate financial stages and bilingual parity.
 */
export function CsrExpenditureSummary({
  rows,
  stats,
  t,
  locale,
}: {
  rows: PublicProjectRow[];
  stats: HomeStats;
  t: Dict;
  locale: Locale;
}) {
  const c = COPY[locale];
  const isHi = locale === 'hi';

  const fyRows = aggregateRows(
    rows,
    (r) => r.fy ?? '__none__',
    (key) => ({
      label: key === '__none__' ? c.fyNotRecorded : isHi ? `वित्त वर्ष ${key}` : `FY ${key}`,
      href: key === '__none__' ? '/projects' : `/projects?fy=${encodeURIComponent(key)}`,
    }),
  ).sort((a, b) => b.key.localeCompare(a.key));

  const sectorRows = aggregateRows(
    rows,
    (r) => r.sector,
    (key) => ({
      label: t.tax.sectors[key as keyof typeof t.tax.sectors]?.label ?? key,
      href: `/projects?sector=${encodeURIComponent(key)}`,
    }),
  ).sort((a, b) => b.projects - a.projects || b.estimated - a.estimated);

  const blockRows = stats.byBlock
    .map((b): SummaryRow => {
      const inBlock = rows.filter((r) => r.blockId === b.id);
      return {
        key: b.id,
        label: isHi ? b.nameHi ?? b.name : b.name,
        secondary: isHi && b.nameHi ? b.name : b.nameHi ?? undefined,
        href: `/projects?block=${encodeURIComponent(b.name)}`,
        projects: b.projects,
        ongoing: b.implementing,
        completed: b.completed,
        estimated: b.estimated,
        commit: inBlock.reduce((s, r) => s + r.fin.commit, 0),
        released: inBlock.reduce((s, r) => s + r.fin.released, 0),
        reported: inBlock.reduce((s, r) => s + r.fin.reported, 0),
        verified: inBlock.reduce((s, r) => s + r.fin.verified, 0),
        beneficiaries: b.beneficiaries,
      };
    })
    .sort((a, b) => b.projects - a.projects || b.estimated - a.estimated);

  const verifiedPct =
    stats.finance.expenditureReported > 0
      ? Math.min(100, Math.round((stats.finance.expenditureVerified / stats.finance.expenditureReported) * 100))
      : 0;

  return (
    <section
      aria-labelledby="csr-summary-title"
      className="border-y border-separator-border bg-background-secondary-default px-4 py-12 sm:px-6"
    >
      <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <header className="flex max-w-3xl flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-caption-1-semibold uppercase tracking-widest text-accent-600">{c.eyebrow}</p>
              {stats.anyDemo ? <Chip color="orange" variant="caption">{t.explore.projects.demoLabel}</Chip> : null}
            </div>
            <h2 id="csr-summary-title" className="text-title-1-semibold text-text-primary">
              {c.title}
            </h2>
            <p className="text-body-regular text-text-secondary">{c.subtitle}</p>
          </header>

          <div className="flex flex-wrap items-center gap-2">
            <ButtonLink href="/impact" variant="primary" size="small">
              <span className="inline-flex items-center gap-1.5">
                <span>{c.impactCta}</span>
                <RiArrowRightLine className="size-4 shrink-0" aria-hidden="true" />
              </span>
            </ButtonLink>
            <ButtonLink href="/reports" variant="secondary" size="small" leadingIcon={RiFileChartLine}>
              {c.reportsCta}
            </ButtonLink>
          </div>
        </div>

        {/* 4 Summary KPI Cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1.5 rounded-3xl border border-border-button-default bg-background-primary-default p-5 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-body-2-medium text-text-secondary">{c.kpis.projects}</span>
              <span className="flex size-8 items-center justify-center rounded-xl bg-background-secondary-default text-accent-600">
                <RiCheckboxCircleLine className="size-4" aria-hidden="true" />
              </span>
            </div>
            <strong className="font-mono text-title-1-semibold text-text-primary tabular-nums">
              {formatNumber(stats.publishedProjects)}
            </strong>
            <span className="text-caption-1-regular text-text-tertiary">
              {c.kpis.projectsHint
                .replace('{open}', formatNumber(stats.openForPartnership))
                .replace('{ongoing}', formatNumber(stats.underImplementation))
                .replace('{done}', formatNumber(stats.completed))}
            </span>
          </div>

          <div className="flex flex-col gap-1.5 rounded-3xl border border-border-button-default bg-background-primary-default p-5 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-body-2-medium text-text-secondary">{c.kpis.committed}</span>
              <span className="flex size-8 items-center justify-center rounded-xl bg-background-secondary-default text-accent-600">
                <RiHandCoinLine className="size-4" aria-hidden="true" />
              </span>
            </div>
            <strong className="font-mono text-title-1-semibold text-text-primary tabular-nums">
              {formatINRCompact(stats.finance.csrCommitment)}
            </strong>
            <span className="text-caption-1-regular text-text-tertiary">{c.kpis.committedHint}</span>
          </div>

          <div className="flex flex-col gap-1.5 rounded-3xl border border-border-button-default bg-background-primary-default p-5 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-body-2-medium text-text-secondary">{c.kpis.released}</span>
              <span className="flex size-8 items-center justify-center rounded-xl bg-background-secondary-default text-accent-600">
                <RiFundsLine className="size-4" aria-hidden="true" />
              </span>
            </div>
            <strong className="font-mono text-title-1-semibold text-text-primary tabular-nums">
              {formatINRCompact(stats.finance.fundsReleased)}
            </strong>
            <span className="text-caption-1-regular text-text-tertiary">{c.kpis.releasedHint}</span>
          </div>

          <div className="flex flex-col gap-1.5 rounded-3xl border border-border-button-default bg-background-primary-default p-5 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-body-2-medium text-text-secondary">{c.kpis.verified}</span>
              <span className="flex size-8 items-center justify-center rounded-xl bg-background-secondary-default text-status-lime-text">
                <RiVerifiedBadgeLine className="size-4" aria-hidden="true" />
              </span>
            </div>
            <strong className="font-mono text-title-1-semibold text-text-primary tabular-nums">
              {formatINRCompact(stats.finance.expenditureVerified)}
            </strong>
            <span className="text-caption-1-regular text-text-tertiary">
              {c.kpis.verifiedHint.replace('{reported}', formatINRCompact(stats.finance.expenditureReported))}
            </span>
          </div>
        </div>

        {/* Context strip + verification progress */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border-button-default bg-background-primary-default px-4 py-3 lg:col-span-7">
            <span className="inline-flex items-center gap-2 text-body-2-regular text-text-secondary">
              <RiBuilding2Line className="size-4 text-accent-600" aria-hidden="true" />
              <span>{c.pills.partners}:</span>
              <strong className="font-mono font-semibold text-text-primary tabular-nums">
                {formatNumber(stats.verifiedOrganizations)}
              </strong>
            </span>
            <span className="text-separator-border" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-2 text-body-2-regular text-text-secondary">
              <RiGroupLine className="size-4 text-accent-600" aria-hidden="true" />
              <span>{c.pills.beneficiaries}:</span>
              <strong className="font-mono font-semibold text-text-primary tabular-nums">
                {formatNumber(stats.targetBeneficiaries)}
              </strong>
            </span>
            <span className="text-separator-border" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-2 text-body-2-regular text-text-secondary">
              <RiMapPin2Line className="size-4 text-accent-600" aria-hidden="true" />
              <span>{c.pills.outlay}:</span>
              <strong className="font-mono font-semibold text-text-primary tabular-nums">
                {formatINRCompact(stats.finance.estimated)}
              </strong>
            </span>
          </div>

          <div className="flex items-center rounded-2xl border border-border-button-default bg-background-primary-default px-4 py-3 lg:col-span-5">
            <ProgressBar
              label={c.verifiedShare}
              value={verifiedPct}
              tone={verifiedPct >= 75 ? 'success' : 'warning'}
              hasValueLabel
            />
          </div>
        </div>

        {/* Tabbed Breakdown Tables (csr.gov.in Summary style) */}
        <SurfaceCard padding="md">
          <Tabs defaultSelectedKey="fy">
            <TabList
              aria-label={c.tabs.aria}
              className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <Tab id="fy" count={fyRows.length}>{c.tabs.fy}</Tab>
              <Tab id="sector" count={sectorRows.length}>{c.tabs.sector}</Tab>
              <Tab id="block" count={blockRows.length}>{c.tabs.block}</Tab>
            </TabList>

            <TabPanel id="fy">
              <SummaryTable rows={fyRows} firstCol={c.cols.fy} cols={c.cols} empty={c.empty} />
            </TabPanel>
            <TabPanel id="sector">
              <SummaryTable rows={sectorRows} firstCol={c.cols.sector} cols={c.cols} empty={c.empty} />
            </TabPanel>
            <TabPanel id="block">
              <SummaryTable rows={blockRows} firstCol={c.cols.block} cols={c.cols} empty={c.empty} />
            </TabPanel>
          </Tabs>
        </SurfaceCard>

        {stats.anyDemo ? (
          <p className="text-caption-1-regular text-text-tertiary">{c.demoNote}</p>
        ) : null}
      </div>
    </section>
  );
}

function SummaryTable({
  rows,
  firstCol,
  cols,
  empty,
}: {
  rows: SummaryRow[];
  firstCol: string;
  cols: (typeof COPY)['en']['cols'] | (typeof COPY)['hi']['cols'];
  empty: string;
}) {
  if (rows.length === 0) {
    return <p className="py-4 text-body-2-regular text-text-secondary">{empty}</p>;
  }

  return (
    <SimpleTable
      ariaLabel={firstCol}
      headers={[
        firstCol,
        cols.projects,
        cols.ongoing,
        cols.completed,
        cols.estimated,
        cols.commit,
        cols.released,
        cols.verified,
        cols.beneficiaries,
      ]}
    >
      {rows.map((r) => (
        <SimpleRow key={r.key}>
          <SimpleCell>
            <Link href={r.href} className="font-medium text-accent-600 hover:underline">
              {r.label}
            </Link>
            {r.secondary ? <span className="ms-1.5 text-caption-1-regular text-text-tertiary">{r.secondary}</span> : null}
          </SimpleCell>
          <SimpleCell align="end">
            <span className="font-mono font-semibold tabular-nums">{formatNumber(r.projects)}</span>
          </SimpleCell>
          <SimpleCell align="end">
            <span className="font-mono tabular-nums text-text-secondary">{formatNumber(r.ongoing)}</span>
          </SimpleCell>
          <SimpleCell align="end">
            <span className="font-mono tabular-nums text-text-secondary">{formatNumber(r.completed)}</span>
          </SimpleCell>
          <SimpleCell align="end">
            <span className="font-mono tabular-nums">{formatINRCompact(r.estimated)}</span>
          </SimpleCell>
          <SimpleCell align="end">
            <span className="font-mono tabular-nums">{formatINRCompact(r.commit)}</span>
          </SimpleCell>
          <SimpleCell align="end">
            <span className="font-mono tabular-nums">{formatINRCompact(r.released)}</span>
          </SimpleCell>
          <SimpleCell align="end">
            <span className="font-mono font-semibold tabular-nums text-text-primary">{formatINRCompact(r.verified)}</span>
          </SimpleCell>
          <SimpleCell align="end">
            <span className="font-mono tabular-nums text-text-secondary">{formatNumber(r.beneficiaries)}</span>
          </SimpleCell>
        </SimpleRow>
      ))}
    </SimpleTable>
  );
}
