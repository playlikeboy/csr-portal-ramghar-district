'use client';

import {useMemo, useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {Locale} from '@/lib/i18n/config';
import type {Dict} from '@/lib/i18n/dictionaries';
import {formatINRCompact, formatNumber} from '@/lib/format';
import {SECTORS, type Sector} from '@/server/db/schema';
import type {PublicProjectRow, getPublicStats} from '@/server/services/public';
import type {VerifiedPartnerOrg} from './partner-logos-marquee';
import {cx} from '@/utils/cx';

type HomeStats = Awaited<ReturnType<typeof getPublicStats>>;

const CHART_PALETTE = ['#1484a6', '#9ab858', '#ea7929', '#d8b74b', '#0d75f5', '#08b2f0'];

/** Geographic relative polygons for Ramgarh district's 6 blocks (SVG viewBox 0 0 420 300). */
const BLOCK_SHAPES: Array<{
  name: string;
  path: string;
  labelX: number;
  labelY: number;
}> = [
  {name: 'Mandu', path: 'M145,28 L272,22 L288,108 L205,126 L138,102 Z', labelX: 214, labelY: 74},
  {name: 'Patratu', path: 'M24,84 L138,102 L152,188 L122,238 L34,205 Z', labelX: 88, labelY: 162},
  {name: 'Ramgarh', path: 'M138,102 L205,126 L224,202 L152,188 Z', labelX: 180, labelY: 158},
  {name: 'Chitarpur', path: 'M205,126 L288,108 L314,176 L248,202 L224,202 Z', labelX: 256, labelY: 162},
  {name: 'Dulmi', path: 'M224,202 L248,202 L314,176 L326,254 L236,268 Z', labelX: 274, labelY: 226},
  {name: 'Gola', path: 'M288,108 L392,130 L394,252 L326,254 L314,176 Z', labelX: 352, labelY: 194},
];

const SECTOR_SHORT: Record<Sector, {en: string; hi: string; tone: 'sky' | 'blue' | 'aqua'}> = {
  EDUCATION: {en: 'Education', hi: 'शिक्षा', tone: 'blue'},
  HEALTHCARE: {en: 'Healthcare', hi: 'स्वास्थ्य', tone: 'sky'},
  NUTRITION: {en: 'Nutrition', hi: 'पोषण', tone: 'aqua'},
  WATER_SANITATION: {en: 'Water & Sanitation', hi: 'जल एवं स्वच्छता', tone: 'blue'},
  ENVIRONMENT: {en: 'Environment', hi: 'पर्यावरण', tone: 'sky'},
  LIVELIHOODS: {en: 'Livelihoods', hi: 'आजीविका', tone: 'aqua'},
  WOMEN_EMPOWERMENT: {en: 'Women Emp.', hi: 'महिला सशक्तिकरण', tone: 'sky'},
  SPORTS: {en: 'Sports', hi: 'खेल', tone: 'blue'},
  RURAL_DEVELOPMENT: {en: 'Rural Dev.', hi: 'ग्रामीण विकास', tone: 'aqua'},
};

const HEX_STYLE: Record<'sky' | 'blue' | 'aqua', string> = {
  sky: 'bg-portal-hex-sky text-white',
  blue: 'bg-portal-hex-blue text-white',
  aqua: 'bg-portal-hex-aqua text-portal-hex-aqua-text',
};

function fmtInrTick(v: number) {
  if (v >= 1e7) return `₹${(v / 1e7).toFixed(1)}Cr`;
  if (v >= 1e5) return `₹${(v / 1e5).toFixed(1)}L`;
  if (v >= 1e3) return `₹${(v / 1e3).toFixed(0)}k`;
  return `₹${v}`;
}

/**
 * FY-wise KPI strip, Ramgarh 6-block map, Schedule VII sector hexagons, and top blocks/partners charts,
 * modeled directly on the National CSR Portal (csr.gov.in).
 */
export function CsrPortalDashboard({
  rows,
  stats,
  partners,
  t,
  locale,
}: {
  rows: PublicProjectRow[];
  stats: HomeStats;
  partners: VerifiedPartnerOrg[];
  t: Dict;
  locale: Locale;
}) {
  const router = useRouter();
  const isHi = locale === 'hi';

  const fys = useMemo(() => {
    const discovered = [...new Set(rows.map((r) => r.fy).filter((x): x is string => Boolean(x)))].sort().reverse();
    return discovered.length > 0 ? discovered : ['2026-27', '2025-26'];
  }, [rows]);

  const [selectedTab, setSelectedTab] = useState<string>('ALL');
  const [hoveredBlock, setHoveredBlock] = useState<string | null>(null);
  const [hoveredSector, setHoveredSector] = useState<Sector | null>(null);

  const isComparative = selectedTab === 'COMPARATIVE';
  const activeRows = useMemo(() => {
    if (selectedTab === 'ALL' || isComparative) return rows;
    return rows.filter((r) => r.fy === selectedTab);
  }, [rows, selectedTab, isComparative]);

  const kpis = useMemo(() => {
    const partnerSet = new Set<string>();
    let verified = 0;
    let committed = 0;
    let estimated = 0;
    const blockSet = new Set<string>();
    const sectorSet = new Set<string>();

    for (const r of activeRows) {
      for (const oid of r.partnerOrgIds) partnerSet.add(oid);
      verified += r.fin.verified;
      committed += r.fin.commit;
      estimated += r.estimatedBudget;
      blockSet.add(r.blockName);
      sectorSet.add(r.sector);
    }
    return {
      partners: partnerSet.size > 0 ? partnerSet.size : selectedTab === 'ALL' ? partners.length : 0,
      verified,
      committed,
      estimated,
      blocks: blockSet.size,
      projects: activeRows.length,
      sectors: sectorSet.size,
    };
  }, [activeRows, partners.length, selectedTab]);

  const blockMetrics = useMemo(() => {
    const map = new Map<string, {name: string; nameHi: string | null; projects: number; verified: number; committed: number; estimated: number}>();
    for (const b of stats.byBlock) {
      map.set(b.name, {name: b.name, nameHi: b.nameHi, projects: 0, verified: 0, committed: 0, estimated: 0});
    }
    for (const r of activeRows) {
      const cur = map.get(r.blockName) ?? {name: r.blockName, nameHi: r.blockNameHi, projects: 0, verified: 0, committed: 0, estimated: 0};
      cur.projects += 1;
      cur.verified += r.fin.verified;
      cur.committed += r.fin.commit;
      cur.estimated += r.estimatedBudget;
      map.set(r.blockName, cur);
    }
    return [...map.values()];
  }, [activeRows, stats.byBlock]);

  const maxBlockValue = useMemo(
    () => Math.max(1, ...blockMetrics.map((b) => b.verified || b.committed || b.estimated || b.projects)),
    [blockMetrics],
  );

  const sectorMetrics = useMemo(() => {
    const map = new Map<Sector, {sector: Sector; projects: number; amount: number}>();
    for (const s of SECTORS) map.set(s, {sector: s, projects: 0, amount: 0});
    for (const r of activeRows) {
      const cur = map.get(r.sector)!;
      cur.projects += 1;
      cur.amount += r.fin.verified > 0 ? r.fin.verified : r.fin.commit > 0 ? r.fin.commit : r.estimatedBudget;
    }
    return SECTORS.map((s) => map.get(s)!);
  }, [activeRows]);

  const blockBarData = useMemo(
    () =>
      [...blockMetrics]
        .map((b) => ({
          block: b.name,
          label: isHi ? b.nameHi || b.name : b.name,
          value: b.verified > 0 ? b.verified : b.committed > 0 ? b.committed : b.estimated,
          projects: b.projects,
          href: `/projects?block=${encodeURIComponent(b.name)}`,
        }))
        .sort((a, b) => b.value - a.value),
    [blockMetrics, isHi],
  );

  const partnerBarData = useMemo(() => {
    const orgNames = new Map(partners.map((o) => [o.id, o.name]));
    const spendByOrg = new Map<string, {id: string; name: string; amount: number; projects: number}>();
    for (const r of activeRows) {
      const ids = r.funderOrgIds.length > 0 ? r.funderOrgIds : r.partnerOrgIds;
      const amt = r.fin.verified > 0 ? r.fin.verified : r.fin.commit > 0 ? r.fin.commit : r.estimatedBudget;
      for (const oid of ids) {
        const name = orgNames.get(oid);
        if (!name) continue;
        const cur = spendByOrg.get(oid) ?? {id: oid, name, amount: 0, projects: 0};
        cur.amount += amt;
        cur.projects += 1;
        spendByOrg.set(oid, cur);
      }
    }
    return [...spendByOrg.values()]
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 8)
      .map((x) => ({
        label: x.name.length > 26 ? `${x.name.slice(0, 24)}…` : x.name,
        fullName: x.name,
        value: x.amount,
        projects: x.projects,
        href: `/projects?org=${encodeURIComponent(x.id)}`,
      }));
  }, [activeRows, partners]);

  const comparativeData = useMemo(
    () =>
      fys
        .slice()
        .reverse()
        .map((fy) => {
          const list = rows.filter((r) => r.fy === fy);
          return {
            fy: `FY ${fy}`,
            estimated: list.reduce((s, r) => s + r.estimatedBudget, 0),
            committed: list.reduce((s, r) => s + r.fin.commit, 0),
            verified: list.reduce((s, r) => s + r.fin.verified, 0),
            projects: list.length,
          };
        }),
    [fys, rows],
  );

  const activeBlockMeta = hoveredBlock ? blockMetrics.find((b) => b.name === hoveredBlock) : null;
  const activeSectorMeta = hoveredSector ? sectorMetrics.find((s) => s.sector === hoveredSector) : null;

  const tabs = [
    {id: 'ALL', label: isHi ? 'सभी वर्ष' : 'All Years'},
    ...fys.map((fy) => ({id: fy, label: isHi ? `वित्त वर्ष ${fy}` : `FY ${fy}`})),
    {id: 'COMPARATIVE', label: isHi ? 'तुलनात्मक' : 'Comparative'},
  ];

  return (
    <section aria-label={isHi ? 'ज़िला CSR व्यय सारांश' : 'District CSR Expenditure Summary'} className="w-full">
      {/* FY Tabs Bar */}
      <div className="border-b border-separator-border bg-background-primary-default">
        <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between gap-4 overflow-x-auto px-4 [scrollbar-width:none] sm:px-6 [&::-webkit-scrollbar]:hidden">
          <div role="tablist" aria-label={isHi ? 'वित्तीय वर्ष चुनें' : 'Select Financial Year'} className="flex items-center gap-1 sm:gap-2">
            {tabs.map((tab) => {
              const selected = selectedTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setSelectedTab(tab.id)}
                  className={cx(
                    'relative cursor-pointer px-4 py-3.5 text-body-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
                    selected
                      ? 'border-b-2 border-portal-active font-semibold text-portal-active'
                      : 'text-text-secondary hover:text-text-primary',
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          {stats.anyDemo ? (
            <span className="hidden shrink-0 rounded-full bg-status-orange-background px-2.5 py-0.5 text-caption-1-semibold text-status-orange-text md:inline">
              {t.explore.projects.demoLabel}
            </span>
          ) : null}
        </div>
      </div>

      {/* 5-Column KPI Strip (csr.gov.in green numerals + vertical dividers) */}
      <div className="bg-background-primary-default border-b border-separator-border">
        <div className="mx-auto grid w-full max-w-[1280px] grid-cols-2 divide-y divide-separator-border px-4 py-6 sm:grid-cols-3 sm:divide-y-0 sm:px-6 lg:grid-cols-5 lg:divide-x">
          <div className="flex flex-col items-center justify-center gap-1 px-3 py-2 text-center">
            <strong className="font-mono text-2xl font-bold text-portal-kpi-accent tabular-nums sm:text-3xl">
              {formatNumber(kpis.partners)}
            </strong>
            <span className="text-caption-1-medium text-text-secondary">
              {isHi ? 'CSR साझेदार संस्थाएँ' : 'CSR Partners & Agencies'}
            </span>
          </div>
          <div className="flex flex-col items-center justify-center gap-1 px-3 py-2 text-center">
            <strong className="font-mono text-2xl font-bold text-portal-kpi-accent tabular-nums sm:text-3xl">
              {formatINRCompact(kpis.verified > 0 ? kpis.verified : kpis.committed)}
            </strong>
            <span className="text-caption-1-medium text-text-secondary">
              {kpis.verified > 0
                ? isHi ? 'सत्यापित CSR व्यय' : 'Verified CSR Spend (INR)'
                : isHi ? 'प्रतिबद्ध CSR राशि' : 'Committed CSR (INR)'}
            </span>
          </div>
          <div className="flex flex-col items-center justify-center gap-1 px-3 py-2 text-center">
            <strong className="font-mono text-2xl font-bold text-portal-kpi-accent tabular-nums sm:text-3xl">
              {formatNumber(kpis.blocks)} / 6
            </strong>
            <span className="text-caption-1-medium text-text-secondary">
              {isHi ? 'रामगढ़ प्रखंड शामिल' : 'District Blocks Covered'}
            </span>
          </div>
          <div className="flex flex-col items-center justify-center gap-1 px-3 py-2 text-center">
            <strong className="font-mono text-2xl font-bold text-portal-kpi-accent tabular-nums sm:text-3xl">
              {formatNumber(kpis.projects)}
            </strong>
            <span className="text-caption-1-medium text-text-secondary">
              {isHi ? 'कुल CSR परियोजनाएँ' : 'Total No. of CSR Projects'}
            </span>
          </div>
          <div className="col-span-2 flex flex-col items-center justify-center gap-1 px-3 py-2 text-center sm:col-span-1">
            <strong className="font-mono text-2xl font-bold text-portal-kpi-accent tabular-nums sm:text-3xl">
              {formatNumber(kpis.sectors)}
            </strong>
            <span className="text-caption-1-medium text-text-secondary">
              {isHi ? 'विकास क्षेत्र' : 'Development Sectors'}
            </span>
          </div>
        </div>
      </div>

      {/* Light-Blue Tinted Analytics Panels (csr.gov.in 2x2 grid) */}
      <div className="bg-portal-surface-tint px-4 py-8 sm:px-6">
        <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-6">
          {isComparative ? (
            <div className="overflow-hidden rounded-xl border border-border-button-default bg-background-primary-default shadow-xs">
              <div className="bg-portal-panel-header text-portal-panel-header-text px-5 py-3 text-body-medium font-semibold">
                {isHi ? 'वित्तीय वर्षवार तुलनात्मक CSR विश्लेषण' : 'Comparative FY-wise CSR Summary (Ramgarh District)'}
              </div>
              <div className="p-4 sm:p-6">
                <div className="h-[320px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={comparativeData} margin={{top: 12, right: 20, left: 8, bottom: 8}}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-separator-border)" />
                      <XAxis dataKey="fy" tick={{fontSize: 12, fill: 'var(--color-text-secondary)'}} />
                      <YAxis tickFormatter={fmtInrTick} tick={{fontSize: 12, fill: 'var(--color-text-secondary)'}} />
                      <Tooltip
                        formatter={(v) => formatINRCompact(Number(v))}
                        contentStyle={{
                          background: 'var(--color-background-primary-default)',
                          border: '1px solid var(--color-border-button-default)',
                          borderRadius: 8,
                          fontSize: 12,
                        }}
                      />
                      <Legend wrapperStyle={{fontSize: 12}} />
                      <Bar dataKey="estimated" name={isHi ? 'अनुमानित लागत' : 'Estimated Outlay'} fill="#1484a6" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="committed" name={isHi ? 'CSR वादा' : 'CSR Committed'} fill="#9ab858" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="verified" name={isHi ? 'सत्यापित व्यय' : 'Verified Spend'} fill="#ea7929" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Panel 1: District Block Choropleth Map */}
            <div className="flex flex-col overflow-hidden rounded-xl border border-border-button-default bg-background-primary-default shadow-xs">
              <div className="flex items-center justify-between gap-2 bg-portal-panel-header px-5 py-3 text-portal-panel-header-text">
                <h2 className="text-body-medium font-semibold">
                  {isHi ? 'CSR व्यय : प्रखंड-वार वितरण (रामगढ़)' : 'CSR Spent: Block Distribution (Ramgarh)'}
                </h2>
                <Link href="/map" className="text-caption-1-medium text-white/90 underline-offset-2 hover:underline">
                  {isHi ? 'विस्तृत नक्शा' : 'Full Map'}
                </Link>
              </div>
              <div className="flex flex-1 flex-col justify-between gap-3 p-4 sm:p-5">
                <div className="flex items-center justify-between text-caption-1-medium text-text-secondary">
                  <span>{isHi ? 'रामगढ़ ज़िला · 6 प्रखंड' : 'Ramgarh District · 6 Blocks'}</span>
                  <span className="text-text-primary">
                    {activeBlockMeta
                      ? `${isHi ? activeBlockMeta.nameHi || activeBlockMeta.name : activeBlockMeta.name}: ${activeBlockMeta.projects} ${isHi ? 'परियोजनाएँ' : 'projects'} · ${formatINRCompact(activeBlockMeta.verified || activeBlockMeta.committed || activeBlockMeta.estimated)}`
                      : isHi ? 'विवरण देखने के लिए प्रखंड पर जाएँ' : 'Hover or click any block'}
                  </span>
                </div>

                <svg viewBox="0 0 420 290" className="mx-auto w-full max-w-[440px]" role="img" aria-label="Ramgarh district 6-block map">
                  {BLOCK_SHAPES.map((shape) => {
                    const m = blockMetrics.find((b) => b.name === shape.name);
                    const score = (m?.verified || m?.committed || m?.estimated || m?.projects || 0) / maxBlockValue;
                    const fill =
                      score >= 0.65
                        ? 'var(--color-portal-choropleth-high)'
                        : score >= 0.28
                          ? 'var(--color-portal-choropleth-mid)'
                          : 'var(--color-portal-choropleth-low)';
                    const darkText = score < 0.28;
                    const isHover = hoveredBlock === shape.name;

                    return (
                      <g
                        key={shape.name}
                        role="button"
                        tabIndex={0}
                        aria-label={`${shape.name}: ${m?.projects ?? 0} projects`}
                        onMouseEnter={() => setHoveredBlock(shape.name)}
                        onMouseLeave={() => setHoveredBlock(null)}
                        onFocus={() => setHoveredBlock(shape.name)}
                        onClick={() => router.push(`/projects?block=${encodeURIComponent(shape.name)}`)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            router.push(`/projects?block=${encodeURIComponent(shape.name)}`);
                          }
                        }}
                        className="cursor-pointer outline-none"
                      >
                        <path
                          d={shape.path}
                          fill={fill}
                          stroke={isHover ? 'var(--color-portal-active)' : 'var(--color-background-primary-default)'}
                          strokeWidth={isHover ? 3 : 2}
                        />
                        <text
                          x={shape.labelX}
                          y={shape.labelY - 4}
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight="600"
                          fill={darkText ? 'var(--color-text-primary)' : '#ffffff'}
                        >
                          {isHi ? m?.nameHi || shape.name : shape.name}
                        </text>
                        <text
                          x={shape.labelX}
                          y={shape.labelY + 11}
                          textAnchor="middle"
                          fontSize="10"
                          fill={darkText ? 'var(--color-text-secondary)' : '#e2e8f0'}
                        >
                          {m?.projects ?? 0} {isHi ? 'परियोजना' : 'proj.'}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {blockMetrics.map((b) => (
                    <Link
                      key={b.name}
                      href={`/projects?block=${encodeURIComponent(b.name)}`}
                      className="rounded-md border border-border-button-default bg-background-secondary-default px-2.5 py-1 text-caption-1-medium text-text-primary hover:border-portal-active hover:text-portal-active"
                    >
                      {isHi ? b.nameHi || b.name : b.name} ({b.projects})
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Panel 2: Development Sector-wise Honeycomb Hexagon Mosaic */}
            <div className="flex flex-col overflow-hidden rounded-xl border border-border-button-default bg-background-primary-default shadow-xs">
              <div className="flex items-center justify-between gap-2 bg-portal-panel-header px-5 py-3 text-portal-panel-header-text">
                <h2 className="text-body-medium font-semibold">
                  {isHi ? 'CSR व्यय : विकास क्षेत्र-वार' : 'CSR Spent: Development Sector-wise'}
                </h2>
                <Link href="/impact" className="text-caption-1-medium text-white/90 underline-offset-2 hover:underline">
                  {isHi ? 'डैशबोर्ड' : 'Analytics'}
                </Link>
              </div>
              <div className="flex flex-1 flex-col justify-between gap-4 p-4 sm:p-5">
                <div className="flex items-center justify-between text-caption-1-medium text-text-secondary">
                  <span>{isHi ? 'अनुसूची VII (Schedule VII)' : 'Schedule VII Focus Sectors'}</span>
                  <span className="text-text-primary">
                    {activeSectorMeta
                      ? `${t.tax.sectors[activeSectorMeta.sector].label}: ${activeSectorMeta.projects} ${isHi ? 'परियोजनाएँ' : 'projects'} · ${formatINRCompact(activeSectorMeta.amount)}`
                      : isHi ? 'क्षेत्र पर क्लिक करें' : 'Click a sector hexagon'}
                  </span>
                </div>

                <div className="mx-auto grid max-w-[460px] grid-cols-3 gap-2.5 py-2">
                  {sectorMetrics.map((s) => {
                    const meta = SECTOR_SHORT[s.sector];
                    return (
                      <Link
                        key={s.sector}
                        href={`/projects?sector=${s.sector}`}
                        onMouseEnter={() => setHoveredSector(s.sector)}
                        onMouseLeave={() => setHoveredSector(null)}
                        onFocus={() => setHoveredSector(s.sector)}
                        style={{clipPath: 'polygon(25% 4%, 75% 4%, 98% 50%, 75% 96%, 25% 96%, 2% 50%)'}}
                        className={cx(
                          'flex aspect-[1.15] flex-col items-center justify-center px-3 py-2 text-center transition-transform hover:scale-105 focus-visible:outline-none',
                          HEX_STYLE[meta.tone],
                        )}
                      >
                        <span className="line-clamp-2 text-caption-1-semibold leading-tight">
                          {isHi ? meta.hi : meta.en}
                        </span>
                        <span className="mt-0.5 font-mono text-[11px] opacity-90 tabular-nums">
                          {s.projects}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Panel 3: Top Blocks Vertical Bar Chart (Screenshot 3 left) */}
            <div className="flex flex-col overflow-hidden rounded-xl border border-border-button-default bg-background-primary-default shadow-xs">
              <div className="bg-portal-panel-header px-5 py-3 text-portal-panel-header-text">
                <h2 className="text-body-medium font-semibold">
                  {isHi ? 'शीर्ष प्रखंड — CSR लागत / व्यय' : 'Ramgarh Blocks by CSR Outlay & Spend'}
                </h2>
              </div>
              <div className="h-[320px] w-full p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={blockBarData} margin={{top: 16, right: 16, left: 4, bottom: 28}}>
                    <CartesianGrid vertical={false} stroke="var(--color-separator-border)" strokeDasharray="3 3" />
                    <XAxis
                      dataKey="label"
                      tick={{fontSize: 12, fill: 'var(--color-text-secondary)'}}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                    />
                    <YAxis tickFormatter={fmtInrTick} tick={{fontSize: 11, fill: 'var(--color-text-secondary)'}} />
                    <Tooltip
                      formatter={(v) => formatINRCompact(Number(v))}
                      contentStyle={{
                        background: 'var(--color-background-primary-default)',
                        border: '1px solid var(--color-border-button-default)',
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Bar
                      dataKey="value"
                      radius={[4, 4, 0, 0]}
                      cursor="pointer"
                      onClick={(d: unknown) => {
                        const href = (d as {payload?: {href?: string}})?.payload?.href;
                        if (href) router.push(href);
                      }}
                    >
                      {blockBarData.map((entry, idx) => (
                        <Cell key={entry.block} fill={CHART_PALETTE[idx % CHART_PALETTE.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Panel 4: Top CSR Partners Horizontal Bar Chart (Screenshot 3 right) */}
            <div className="flex flex-col overflow-hidden rounded-xl border border-border-button-default bg-background-primary-default shadow-xs">
              <div className="bg-portal-panel-header px-5 py-3 text-portal-panel-header-text">
                <h2 className="text-body-medium font-semibold">
                  {isHi ? 'प्रमुख CSR साझेदार (रामगढ़)' : 'Top CSR Partners in Ramgarh'}
                </h2>
              </div>
              <div className="h-[320px] w-full p-4">
                {partnerBarData.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-body-2-regular text-text-secondary">
                    {isHi ? 'इस वित्तीय वर्ष में कोई साझेदार व्यय दर्ज नहीं है।' : 'No partner commitments recorded for this financial year.'}
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={partnerBarData} layout="vertical" margin={{top: 8, right: 64, left: 8, bottom: 8}}>
                      <CartesianGrid horizontal={false} stroke="var(--color-separator-border)" strokeDasharray="3 3" />
                      <XAxis type="number" tickFormatter={fmtInrTick} tick={{fontSize: 11, fill: 'var(--color-text-secondary)'}} />
                      <YAxis type="category" dataKey="label" width={150} tick={{fontSize: 11, fill: 'var(--color-text-primary)'}} interval={0} />
                      <Tooltip
                        formatter={(v) => formatINRCompact(Number(v))}
                        contentStyle={{
                          background: 'var(--color-background-primary-default)',
                          border: '1px solid var(--color-border-button-default)',
                          borderRadius: 8,
                          fontSize: 12,
                        }}
                      />
                      <Bar
                        dataKey="value"
                        radius={[0, 4, 4, 0]}
                        cursor="pointer"
                        onClick={(d: unknown) => {
                          const href = (d as {payload?: {href?: string}})?.payload?.href;
                          if (href) router.push(href);
                        }}
                      >
                        {partnerBarData.map((entry, idx) => (
                          <Cell key={entry.fullName} fill={CHART_PALETTE[idx % CHART_PALETTE.length]} />
                        ))}
                        <LabelList
                          dataKey="value"
                          position="right"
                          formatter={(v: unknown) => formatINRCompact(Number(v))}
                          style={{fontSize: 11, fontWeight: 600, fill: 'var(--color-text-primary)'}}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
