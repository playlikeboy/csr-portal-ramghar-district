'use client';

import {useMemo, useState} from 'react';
import Link from 'next/link';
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
import {
  RiArrowDownSLine,
  RiArrowUpSLine,
  RiCloseLine,
  RiExternalLinkLine,
  RiFilter3Line,
  RiRestartLine,
} from '@remixicon/react';
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {SearchField} from '@/components/base/search-field/search-field';
import {Select, SelectItem} from '@/components/base/select/select';
import type {Locale} from '@/lib/i18n/config';
import type {Dict} from '@/lib/i18n/dictionaries';
import {formatINRCompact, formatNumber} from '@/lib/format';
import {READINESS, SECTORS, type ProjectStatus, type Sector} from '@/server/db/schema';
import type {PublicProjectRow, getPublicStats} from '@/server/services/public';
import type {VerifiedPartnerOrg} from './partner-logos-marquee';
import {cx} from '@/utils/cx';

type HomeStats = Awaited<ReturnType<typeof getPublicStats>>;

const CHART_PALETTE = ['#1484a6', '#9ab858', '#ea7929', '#d8b74b', '#0d75f5', '#08b2f0'];

/** Geographic relative polygons for Ramgarh district's 6 blocks (SVG viewBox 0 0 420 290). */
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

const FUNDING_KEYS = ['FUNDED', 'PARTLY', 'SEEKING', 'CONVERGENCE'] as const;
const SCHEDULE_KEYS = ['ON_TRACK', 'DELAYED', 'COMPLETED', 'NOT_STARTED'] as const;
const PROGRESS_KEYS = ['none', 'p0to25', 'p25to50', 'p50to75', 'p75to99', 'done'] as const;
const BUDGET_BANDS: Array<{key: string; min: number; max: number}> = [
  {key: 'lt10l', min: 0, max: 1_000_000},
  {key: '10to25l', min: 1_000_000, max: 2_500_000},
  {key: '25to50l', min: 2_500_000, max: 5_000_000},
  {key: '50lto1cr', min: 5_000_000, max: 10_000_000},
  {key: 'gt1cr', min: 10_000_000, max: Infinity},
];
const BEN_BANDS: Array<{key: string; min: number; max: number}> = [
  {key: 'lt500', min: 0, max: 500},
  {key: '500to2k', min: 500, max: 2_000},
  {key: '2kto5k', min: 2_000, max: 5_000},
  {key: '5kto10k', min: 5_000, max: 10_000},
  {key: 'gt10k', min: 10_000, max: Infinity},
];

function fmtInrTick(v: number) {
  if (v >= 1e7) return `₹${(v / 1e7).toFixed(1)}Cr`;
  if (v >= 1e5) return `₹${(v / 1e5).toFixed(1)}L`;
  if (v >= 1e3) return `₹${(v / 1e3).toFixed(0)}k`;
  return `₹${v}`;
}

/**
 * FY tabs + full interactive filter bar + KPI strip + Ramgarh 6-block map + Sector hexagons + Bar charts.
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
  const isHi = locale === 'hi';

  const fys = useMemo(() => {
    const discovered = [...new Set(rows.map((r) => r.fy).filter((x): x is string => Boolean(x)))].sort().reverse();
    return discovered.length > 0 ? discovered : ['2026-27', '2025-26'];
  }, [rows]);

  const [selectedTab, setSelectedTab] = useState<string>('ALL');
  const [showMoreFilters, setShowMoreFilters] = useState<boolean>(false);

  // All interactive filter states
  const [query, setQuery] = useState('');
  const [blockFilter, setBlockFilter] = useState('__all__');
  const [panchayatFilter, setPanchayatFilter] = useState('__all__');
  const [sectorFilter, setSectorFilter] = useState('__all__');
  const [statusFilter, setStatusFilter] = useState('__all__');
  const [fundingFilter, setFundingFilter] = useState('__all__');
  const [deptFilter, setDeptFilter] = useState('__all__');
  const [orgFilter, setOrgFilter] = useState('__all__');
  const [readinessFilter, setReadinessFilter] = useState('__all__');
  const [scheduleFilter, setScheduleFilter] = useState('__all__');
  const [progressFilter, setProgressFilter] = useState('__all__');
  const [budgetFilter, setBudgetFilter] = useState('__all__');
  const [benFilter, setBenFilter] = useState('__all__');

  const [hoveredBlock, setHoveredBlock] = useState<string | null>(null);
  const [hoveredSector, setHoveredSector] = useState<Sector | null>(null);

  const departments = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of rows) m.set(r.departmentId, r.departmentName);
    return [...m.entries()].map(([id, name]) => ({id, name})).sort((a, b) => a.name.localeCompare(b.name));
  }, [rows]);

  const statusesPresent = useMemo(() => {
    return [...new Set(rows.map((r) => r.status))];
  }, [rows]);

  const panchayatsAvailable = useMemo(() => {
    const src = blockFilter === '__all__' ? rows : rows.filter((r) => r.blockName === blockFilter);
    return [...new Set(src.map((r) => r.panchayat).filter((x): x is string => Boolean(x)))].sort();
  }, [rows, blockFilter]);

  const activePartnersOptions = useMemo(() => {
    const idsInRows = new Set(rows.flatMap((r) => r.partnerOrgIds));
    return partners
      .filter((p) => idsInRows.has(p.id) || !/^e2e\b/i.test(p.name))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [partners, rows]);

  const isComparative = selectedTab === 'COMPARATIVE';

  // Non-FY filters applied across all visualizations (Comparative compares across FYs under active filters)
  const nonFyRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const bBand = BUDGET_BANDS.find((b) => b.key === budgetFilter);
    const nBand = BEN_BANDS.find((b) => b.key === benFilter);

    return rows.filter((r) => {
      if (q) {
        const hay = `${r.title} ${r.referenceNumber} ${r.departmentName} ${r.blockName} ${r.panchayat ?? ''} ${r.village ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (blockFilter !== '__all__' && r.blockName !== blockFilter) return false;
      if (panchayatFilter !== '__all__' && r.panchayat !== panchayatFilter) return false;
      if (sectorFilter !== '__all__' && r.sector !== sectorFilter) return false;
      if (statusFilter !== '__all__' && r.status !== statusFilter) return false;
      if (fundingFilter !== '__all__' && !r.funding.includes(fundingFilter as PublicProjectRow['funding'][number])) return false;
      if (deptFilter !== '__all__' && r.departmentId !== deptFilter) return false;
      if (orgFilter !== '__all__' && !r.partnerOrgIds.includes(orgFilter)) return false;
      if (readinessFilter !== '__all__' && r.readinessStatus !== readinessFilter) return false;
      if (scheduleFilter !== '__all__' && r.schedule !== scheduleFilter) return false;
      if (progressFilter !== '__all__' && r.progressBand !== progressFilter) return false;
      if (bBand && (r.estimatedBudget < bBand.min || r.estimatedBudget >= bBand.max)) return false;
      if (nBand) {
        const ben = r.targetBeneficiaries ?? 0;
        if (ben < nBand.min || ben >= nBand.max) return false;
      }
      return true;
    });
  }, [
    rows,
    query,
    blockFilter,
    panchayatFilter,
    sectorFilter,
    statusFilter,
    fundingFilter,
    deptFilter,
    orgFilter,
    readinessFilter,
    scheduleFilter,
    progressFilter,
    budgetFilter,
    benFilter,
  ]);

  const activeRows = useMemo(() => {
    if (selectedTab === 'ALL' || isComparative) return nonFyRows;
    return nonFyRows.filter((r) => r.fy === selectedTab);
  }, [nonFyRows, selectedTab, isComparative]);

  const clearAllFilters = () => {
    setSelectedTab('ALL');
    setQuery('');
    setBlockFilter('__all__');
    setPanchayatFilter('__all__');
    setSectorFilter('__all__');
    setStatusFilter('__all__');
    setFundingFilter('__all__');
    setDeptFilter('__all__');
    setOrgFilter('__all__');
    setReadinessFilter('__all__');
    setScheduleFilter('__all__');
    setProgressFilter('__all__');
    setBudgetFilter('__all__');
    setBenFilter('__all__');
  };

  const projectsHref = useMemo(() => {
    const sp = new URLSearchParams();
    if (query.trim()) sp.set('q', query.trim());
    if (selectedTab !== 'ALL' && selectedTab !== 'COMPARATIVE') sp.set('fy', selectedTab);
    if (blockFilter !== '__all__') sp.set('block', blockFilter);
    if (panchayatFilter !== '__all__') sp.set('panchayat', panchayatFilter);
    if (sectorFilter !== '__all__') sp.set('sector', sectorFilter);
    if (statusFilter !== '__all__') sp.set('status', statusFilter);
    if (fundingFilter !== '__all__') sp.set('funding', fundingFilter);
    if (deptFilter !== '__all__') sp.set('dept', deptFilter);
    if (orgFilter !== '__all__') sp.set('org', orgFilter);
    if (readinessFilter !== '__all__') sp.set('readiness', readinessFilter);
    if (scheduleFilter !== '__all__') sp.set('schedule', scheduleFilter);
    if (progressFilter !== '__all__') sp.set('progress', progressFilter);
    if (budgetFilter !== '__all__') sp.set('budgetBand', budgetFilter);
    if (benFilter !== '__all__') sp.set('benBand', benFilter);
    const qs = sp.toString();
    return qs ? `/projects?${qs}` : '/projects';
  }, [
    query,
    selectedTab,
    blockFilter,
    panchayatFilter,
    sectorFilter,
    statusFilter,
    fundingFilter,
    deptFilter,
    orgFilter,
    readinessFilter,
    scheduleFilter,
    progressFilter,
    budgetFilter,
    benFilter,
  ]);

  const activeChips = useMemo(() => {
    const list: Array<{key: string; label: string; clear: () => void}> = [];
    if (selectedTab !== 'ALL' && selectedTab !== 'COMPARATIVE') {
      list.push({key: 'fy', label: `FY: ${selectedTab}`, clear: () => setSelectedTab('ALL')});
    }
    if (query.trim()) list.push({key: 'q', label: `"${query.trim()}"`, clear: () => setQuery('')});
    if (blockFilter !== '__all__') {
      list.push({key: 'block', label: `${isHi ? 'प्रखंड' : 'Block'}: ${blockFilter}`, clear: () => { setBlockFilter('__all__'); setPanchayatFilter('__all__'); }});
    }
    if (panchayatFilter !== '__all__') {
      list.push({key: 'panchayat', label: `${isHi ? 'पंचायत' : 'Panchayat'}: ${panchayatFilter}`, clear: () => setPanchayatFilter('__all__')});
    }
    if (sectorFilter !== '__all__') {
      list.push({
        key: 'sector',
        label: t.tax.sectors[sectorFilter as Sector]?.label ?? sectorFilter,
        clear: () => setSectorFilter('__all__'),
      });
    }
    if (statusFilter !== '__all__') {
      list.push({
        key: 'status',
        label: t.tax.status[statusFilter as ProjectStatus] ?? statusFilter,
        clear: () => setStatusFilter('__all__'),
      });
    }
    if (fundingFilter !== '__all__') {
      list.push({
        key: 'funding',
        label: (t.tax.funding as Record<string, string>)[fundingFilter] ?? fundingFilter,
        clear: () => setFundingFilter('__all__'),
      });
    }
    if (deptFilter !== '__all__') {
      const name = departments.find((d) => d.id === deptFilter)?.name ?? deptFilter;
      list.push({key: 'dept', label: name, clear: () => setDeptFilter('__all__')});
    }
    if (orgFilter !== '__all__') {
      const name = activePartnersOptions.find((o) => o.id === orgFilter)?.name ?? orgFilter;
      list.push({key: 'org', label: name, clear: () => setOrgFilter('__all__')});
    }
    if (readinessFilter !== '__all__') {
      list.push({
        key: 'readiness',
        label: (t.tax.readiness as Record<string, string>)[readinessFilter] ?? readinessFilter,
        clear: () => setReadinessFilter('__all__'),
      });
    }
    if (scheduleFilter !== '__all__') {
      list.push({
        key: 'schedule',
        label: (t.tax.schedule as Record<string, string>)[scheduleFilter] ?? scheduleFilter,
        clear: () => setScheduleFilter('__all__'),
      });
    }
    if (progressFilter !== '__all__') {
      list.push({
        key: 'progress',
        label: (t.tax.progressBands as Record<string, string>)[progressFilter] ?? progressFilter,
        clear: () => setProgressFilter('__all__'),
      });
    }
    if (budgetFilter !== '__all__') {
      list.push({
        key: 'budget',
        label: (t.tax.budgetBands as Record<string, string>)[budgetFilter] ?? budgetFilter,
        clear: () => setBudgetFilter('__all__'),
      });
    }
    if (benFilter !== '__all__') {
      list.push({
        key: 'ben',
        label: (t.tax.benBands as Record<string, string>)[benFilter] ?? benFilter,
        clear: () => setBenFilter('__all__'),
      });
    }
    return list;
  }, [
    selectedTab,
    query,
    blockFilter,
    panchayatFilter,
    sectorFilter,
    statusFilter,
    fundingFilter,
    deptFilter,
    orgFilter,
    readinessFilter,
    scheduleFilter,
    progressFilter,
    budgetFilter,
    benFilter,
    isHi,
    t,
    departments,
    activePartnersOptions,
  ]);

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
      partners: partnerSet.size > 0 ? partnerSet.size : activeChips.length === 0 ? partners.length : 0,
      verified,
      committed,
      estimated,
      blocks: blockSet.size,
      projects: activeRows.length,
      sectors: sectorSet.size,
    };
  }, [activeRows, partners.length, activeChips.length]);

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
    return [...map.values()].sort((a, b) => (b.verified || b.committed || b.estimated) - (a.verified || a.committed || a.estimated));
  }, [stats.byBlock, activeRows]);

  const maxBlockValue = useMemo(
    () => Math.max(1, ...blockMetrics.map((b) => b.verified || b.committed || b.estimated || b.projects)),
    [blockMetrics],
  );

  const sectorMetrics = useMemo(() => {
    const map = new Map<Sector, {projects: number; amount: number}>();
    for (const s of SECTORS) map.set(s, {projects: 0, amount: 0});
    for (const r of activeRows) {
      const cur = map.get(r.sector) ?? {projects: 0, amount: 0};
      cur.projects += 1;
      cur.amount += r.fin.verified || r.fin.commit || r.estimatedBudget;
      map.set(r.sector, cur);
    }
    return SECTORS.map((s) => ({sector: s, ...(map.get(s) ?? {projects: 0, amount: 0})}));
  }, [activeRows]);

  const blockBarData = useMemo(
    () =>
      blockMetrics.map((b) => ({
        block: b.name,
        label: isHi ? b.nameHi || b.name : b.name,
        value: b.verified > 0 ? b.verified : b.committed > 0 ? b.committed : b.estimated,
        projects: b.projects,
      })),
    [blockMetrics, isHi],
  );

  const partnerBarData = useMemo(() => {
    const nameMap = new Map(partners.map((p) => [p.id, p.name]));
    const totals = new Map<string, {id: string; name: string; value: number; projects: number}>();

    for (const r of activeRows) {
      if (r.partnerOrgIds.length === 0) continue;
      const amt = r.fin.verified || r.fin.commit || r.estimatedBudget;
      const share = amt / r.partnerOrgIds.length;
      for (const oid of r.partnerOrgIds) {
        const name = nameMap.get(oid);
        if (!name) continue;
        const cur = totals.get(oid) ?? {id: oid, name, value: 0, projects: 0};
        cur.value += share;
        cur.projects += 1;
        totals.set(oid, cur);
      }
    }

    return [...totals.values()]
      .sort((a, b) => b.value - a.value)
      .slice(0, 8)
      .map((x) => ({
        id: x.id,
        label: x.name.length > 24 ? `${x.name.slice(0, 21)}...` : x.name,
        fullName: x.name,
        value: Math.round(x.value),
        projects: x.projects,
      }));
  }, [activeRows, partners]);

  const comparativeData = useMemo(
    () =>
      fys
        .slice()
        .reverse()
        .map((fy) => {
          const list = nonFyRows.filter((r) => r.fy === fy);
          return {
            fy: `FY ${fy}`,
            estimated: list.reduce((s, r) => s + r.estimatedBudget, 0),
            committed: list.reduce((s, r) => s + r.fin.commit, 0),
            verified: list.reduce((s, r) => s + r.fin.verified, 0),
            projects: list.length,
          };
        }),
    [fys, nonFyRows],
  );

  const activeBlockMeta = hoveredBlock ? blockMetrics.find((b) => b.name === hoveredBlock) : blockFilter !== '__all__' ? blockMetrics.find((b) => b.name === blockFilter) : null;
  const activeSectorMeta = hoveredSector ? sectorMetrics.find((s) => s.sector === hoveredSector) : sectorFilter !== '__all__' ? sectorMetrics.find((s) => s.sector === sectorFilter) : null;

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
            <span className="hidden shrink-0 border border-border-button-default bg-status-orange-background px-2.5 py-0.5 text-caption-1-semibold text-status-orange-text md:inline">
              {t.explore.projects.demoLabel}
            </span>
          ) : null}
        </div>
      </div>

      {/* 5-Column KPI Strip */}
      <div className="border-b border-separator-border bg-background-primary-default">
        <div className="mx-auto grid w-full max-w-[1280px] grid-cols-2 divide-y divide-separator-border px-4 py-5 sm:grid-cols-3 sm:divide-y-0 sm:px-6 lg:grid-cols-5 lg:divide-x">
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
              {formatINRCompact(kpis.verified > 0 ? kpis.verified : kpis.committed > 0 ? kpis.committed : kpis.estimated)}
            </strong>
            <span className="text-caption-1-medium text-text-secondary">
              {kpis.verified > 0
                ? isHi ? 'सत्यापित CSR व्यय' : 'Verified CSR Spend (INR)'
                : kpis.committed > 0
                  ? isHi ? 'प्रतिबद्ध CSR राशि' : 'Committed CSR (INR)'
                  : isHi ? 'अनुमानित लागत' : 'Estimated Outlay (INR)'}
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

      {/* Main Analytics Canvas */}
      <div className="bg-portal-surface-tint px-4 py-6 sm:px-6 sm:py-8">
        <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-6">
          {/* ALL POSSIBLE LIVE FILTERS PANEL */}
          <div className="overflow-hidden border border-border-button-default bg-background-primary-default shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-portal-panel-header px-5 py-3 text-portal-panel-header-text">
              <div className="flex items-center gap-2">
                <RiFilter3Line className="size-4.5 shrink-0" aria-hidden="true" />
                <h2 className="text-body-medium font-semibold">
                  {isHi ? 'ज़िला CSR डेटा फ़िल्टर (सभी मापदंड)' : 'Filter Ramgarh District CSR Data'}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-caption-1-semibold opacity-95 tabular-nums">
                  {activeRows.length} / {rows.length} {isHi ? 'परियोजनाएँ' : 'projects'}
                </span>
                <ButtonLink href={projectsHref} variant="secondary" size="xs" trailingIcon={RiExternalLinkLine}>
                  {isHi ? 'परियोजना सूची खोलें' : 'Open Register'}
                </ButtonLink>
              </div>
            </div>

            <div className="flex flex-col gap-4 p-4 sm:p-5">
              {/* Row 1: Primary facets */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
                <div className="sm:col-span-2 lg:col-span-2">
                  <SearchField
                    label={isHi ? 'खोजें' : 'Keyword Search'}
                    aria-label={isHi ? 'परियोजना, कोड या ग्राम खोजें' : 'Search project, reference or village'}
                    placeholder={isHi ? 'परियोजना, कोड, पंचायत या विभाग...' : 'Title, ref no., village, department...'}
                    value={query}
                    onChange={setQuery}
                    onClear={() => setQuery('')}
                    shape="rounded"
                  />
                </div>

                <Select
                  label={isHi ? 'प्रखंड (Block)' : 'Block'}
                  selectedKey={blockFilter}
                  onSelectionChange={(k: string | number | null) => {
                    if (k === null) return;
                    setBlockFilter(String(k));
                    setPanchayatFilter('__all__');
                  }}
                >
                  <SelectItem id="__all__">{isHi ? 'सभी प्रखंड (6)' : 'All Blocks (6)'}</SelectItem>
                  {stats.byBlock.map((b) => (
                    <SelectItem key={b.name} id={b.name}>
                      {isHi ? b.nameHi || b.name : b.name}
                    </SelectItem>
                  ))}
                </Select>

                <Select
                  label={isHi ? 'विकास क्षेत्र' : 'Sector (Schedule VII)'}
                  selectedKey={sectorFilter}
                  onSelectionChange={(k: string | number | null) => k !== null && setSectorFilter(String(k))}
                >
                  <SelectItem id="__all__">{isHi ? 'सभी क्षेत्र (9)' : 'All Sectors (9)'}</SelectItem>
                  {SECTORS.map((s) => (
                    <SelectItem key={s} id={s}>
                      {t.tax.sectors[s].label}
                    </SelectItem>
                  ))}
                </Select>

                <Select
                  label={isHi ? 'परियोजना स्थिति' : 'Project Stage'}
                  selectedKey={statusFilter}
                  onSelectionChange={(k: string | number | null) => k !== null && setStatusFilter(String(k))}
                >
                  <SelectItem id="__all__">{isHi ? 'सभी अवस्थाएँ' : 'All Stages'}</SelectItem>
                  {statusesPresent.map((st) => (
                    <SelectItem key={st} id={st}>
                      {t.tax.status[st] ?? st}
                    </SelectItem>
                  ))}
                </Select>

                <Select
                  label={isHi ? 'वित्तपोषण स्थिति' : 'Funding Status'}
                  selectedKey={fundingFilter}
                  onSelectionChange={(k: string | number | null) => k !== null && setFundingFilter(String(k))}
                >
                  <SelectItem id="__all__">{isHi ? 'सभी वित्तपोषण' : 'All Funding'}</SelectItem>
                  {FUNDING_KEYS.map((fk) => (
                    <SelectItem key={fk} id={fk}>
                      {(t.tax.funding as Record<string, string>)[fk] ?? fk}
                    </SelectItem>
                  ))}
                </Select>
              </div>

              {/* Expandable Full Filter Dimensions Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-separator-border pt-3">
                <button
                  type="button"
                  onClick={() => setShowMoreFilters((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-caption-1-semibold text-portal-active hover:underline"
                >
                  {showMoreFilters ? <RiArrowUpSLine className="size-4" aria-hidden="true" /> : <RiArrowDownSLine className="size-4" aria-hidden="true" />}
                  <span>
                    {showMoreFilters
                      ? isHi ? 'अतिरिक्त फ़िल्टर छुपाएँ' : 'Hide advanced filters'
                      : isHi ? 'सभी अतिरिक्त फ़िल्टर दिखाएँ (विभाग, साझेदार, लागत, प्रगति, पंचायत...)' : 'All filters (Partner, Department, Panchayat, Cost, Progress, Schedule)'}
                  </span>
                </button>

                {activeChips.length > 0 ? (
                  <Button variant="ghost" size="xs" leadingIcon={RiRestartLine} onClick={clearAllFilters}>
                    {isHi ? 'सभी फ़िल्टर हटाएँ' : 'Reset all filters'}
                  </Button>
                ) : null}
              </div>

              {showMoreFilters ? (
                <div className="grid grid-cols-1 gap-3 border-t border-separator-border pt-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Select
                    label={isHi ? 'CSR साझेदार / एजेंसी' : 'CSR Partner / Agency'}
                    selectedKey={orgFilter}
                    onSelectionChange={(k: string | number | null) => k !== null && setOrgFilter(String(k))}
                  >
                    <SelectItem id="__all__">{isHi ? 'सभी साझेदार' : 'All Partners'}</SelectItem>
                    {activePartnersOptions.map((o) => (
                      <SelectItem key={o.id} id={o.id}>
                        {o.name}
                      </SelectItem>
                    ))}
                  </Select>

                  <Select
                    label={isHi ? 'विभाग (Department)' : 'Line Department'}
                    selectedKey={deptFilter}
                    onSelectionChange={(k: string | number | null) => k !== null && setDeptFilter(String(k))}
                  >
                    <SelectItem id="__all__">{isHi ? 'सभी विभाग' : 'All Departments'}</SelectItem>
                    {departments.map((d) => (
                      <SelectItem key={d.id} id={d.id}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </Select>

                  <Select
                    label={isHi ? 'पंचायत' : 'Panchayat'}
                    selectedKey={panchayatFilter}
                    onSelectionChange={(k: string | number | null) => k !== null && setPanchayatFilter(String(k))}
                  >
                    <SelectItem id="__all__">{isHi ? 'सभी पंचायतें' : 'All Panchayats'}</SelectItem>
                    {panchayatsAvailable.map((p) => (
                      <SelectItem key={p} id={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </Select>

                  <Select
                    label={isHi ? 'तैयारी स्तर (Readiness)' : 'Project Readiness'}
                    selectedKey={readinessFilter}
                    onSelectionChange={(k: string | number | null) => k !== null && setReadinessFilter(String(k))}
                  >
                    <SelectItem id="__all__">{isHi ? 'सभी स्तर' : 'All Readiness'}</SelectItem>
                    {READINESS.map((rd) => (
                      <SelectItem key={rd} id={rd}>
                        {(t.tax.readiness as Record<string, string>)[rd] ?? rd}
                      </SelectItem>
                    ))}
                  </Select>

                  <Select
                    label={isHi ? 'लागत सीमा' : 'Estimated Outlay'}
                    selectedKey={budgetFilter}
                    onSelectionChange={(k: string | number | null) => k !== null && setBudgetFilter(String(k))}
                  >
                    <SelectItem id="__all__">{isHi ? 'कोई भी लागत' : 'Any Outlay'}</SelectItem>
                    {BUDGET_BANDS.map((b) => (
                      <SelectItem key={b.key} id={b.key}>
                        {(t.tax.budgetBands as Record<string, string>)[b.key] ?? b.key}
                      </SelectItem>
                    ))}
                  </Select>

                  <Select
                    label={isHi ? 'लाभार्थी संख्या' : 'Beneficiary Scale'}
                    selectedKey={benFilter}
                    onSelectionChange={(k: string | number | null) => k !== null && setBenFilter(String(k))}
                  >
                    <SelectItem id="__all__">{isHi ? 'सभी लाभार्थी' : 'All Scales'}</SelectItem>
                    {BEN_BANDS.map((b) => (
                      <SelectItem key={b.key} id={b.key}>
                        {(t.tax.benBands as Record<string, string>)[b.key] ?? b.key}
                      </SelectItem>
                    ))}
                  </Select>

                  <Select
                    label={isHi ? 'समय-सारणी स्थिति' : 'Schedule Health'}
                    selectedKey={scheduleFilter}
                    onSelectionChange={(k: string | number | null) => k !== null && setScheduleFilter(String(k))}
                  >
                    <SelectItem id="__all__">{isHi ? 'सभी स्थिति' : 'All Schedules'}</SelectItem>
                    {SCHEDULE_KEYS.map((sk) => (
                      <SelectItem key={sk} id={sk}>
                        {(t.tax.schedule as Record<string, string>)[sk] ?? sk}
                      </SelectItem>
                    ))}
                  </Select>

                  <Select
                    label={isHi ? 'भौतिक प्रगति' : 'Work Progress'}
                    selectedKey={progressFilter}
                    onSelectionChange={(k: string | number | null) => k !== null && setProgressFilter(String(k))}
                  >
                    <SelectItem id="__all__">{isHi ? 'सभी प्रगति' : 'All Progress'}</SelectItem>
                    {PROGRESS_KEYS.map((pk) => (
                      <SelectItem key={pk} id={pk}>
                        {(t.tax.progressBands as Record<string, string>)[pk] ?? pk}
                      </SelectItem>
                    ))}
                  </Select>
                </div>
              ) : null}

              {activeChips.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2 border-t border-separator-border pt-3">
                  {activeChips.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={chip.clear}
                      className="inline-flex cursor-pointer items-center gap-1 border border-border-button-default bg-portal-surface-tint px-2.5 py-1 text-caption-1-semibold text-text-primary hover:border-portal-active"
                    >
                      <span>{chip.label}</span>
                      <RiCloseLine className="size-3.5" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          {isComparative ? (
            <div className="overflow-hidden border border-border-button-default bg-background-primary-default shadow-xs">
              <div className="bg-portal-panel-header px-5 py-3 text-body-medium font-semibold text-portal-panel-header-text">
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
                          borderRadius: 0,
                          fontSize: 12,
                        }}
                      />
                      <Legend wrapperStyle={{fontSize: 12}} />
                      <Bar dataKey="estimated" name={isHi ? 'अनुमानित लागत' : 'Estimated Outlay'} fill="#1484a6" radius={0} />
                      <Bar dataKey="committed" name={isHi ? 'CSR वादा' : 'CSR Committed'} fill="#9ab858" radius={0} />
                      <Bar dataKey="verified" name={isHi ? 'सत्यापित व्यय' : 'Verified Spend'} fill="#ea7929" radius={0} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Panel 1: District Block Choropleth Map (click toggles inline filter!) */}
            <div className="flex flex-col overflow-hidden border border-border-button-default bg-background-primary-default shadow-xs">
              <div className="flex items-center justify-between gap-2 bg-portal-panel-header px-5 py-3 text-portal-panel-header-text">
                <h2 className="text-body-medium font-semibold">
                  {isHi ? 'CSR व्यय : प्रखंड-वार वितरण (रामगढ़)' : 'CSR Spent: Block Distribution (Ramgarh)'}
                </h2>
                <Link href={blockFilter !== '__all__' ? `/map?block=${encodeURIComponent(blockFilter)}` : '/map'} className="text-caption-1-medium text-white/90 underline-offset-2 hover:underline">
                  {isHi ? 'GIS नक्शा →' : 'Full GIS Map →'}
                </Link>
              </div>
              <div className="flex flex-1 flex-col justify-between gap-3 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-caption-1-medium text-text-secondary">
                  <span>{isHi ? 'रामगढ़ ज़िला · 6 प्रखंड (क्लिक कर फ़िल्टर करें)' : 'Ramgarh District · 6 Blocks (click to filter)'}</span>
                  <span className="font-medium text-text-primary">
                    {activeBlockMeta
                      ? `${isHi ? activeBlockMeta.nameHi || activeBlockMeta.name : activeBlockMeta.name}: ${activeBlockMeta.projects} ${isHi ? 'परियोजनाएँ' : 'projects'} · ${formatINRCompact(activeBlockMeta.verified || activeBlockMeta.committed || activeBlockMeta.estimated)}`
                      : isHi ? 'प्रखंड चुनें' : 'Select or hover any block'}
                  </span>
                </div>

                <svg viewBox="0 0 420 290" className="mx-auto w-full max-w-[440px]" role="img" aria-label="Ramgarh district 6-block interactive map">
                  {BLOCK_SHAPES.map((shape) => {
                    const m = blockMetrics.find((b) => b.name === shape.name);
                    const score = (m?.verified || m?.committed || m?.estimated || m?.projects || 0) / maxBlockValue;
                    const isSelected = blockFilter === shape.name;
                    const fill = isSelected
                      ? 'var(--color-portal-active)'
                      : score >= 0.65
                        ? 'var(--color-portal-choropleth-high)'
                        : score >= 0.28
                          ? 'var(--color-portal-choropleth-mid)'
                          : 'var(--color-portal-choropleth-low)';
                    const darkText = !isSelected && score < 0.28;
                    const isHover = hoveredBlock === shape.name;

                    return (
                      <g
                        key={shape.name}
                        role="button"
                        tabIndex={0}
                        aria-pressed={isSelected}
                        aria-label={`${shape.name}: ${m?.projects ?? 0} projects`}
                        onMouseEnter={() => setHoveredBlock(shape.name)}
                        onMouseLeave={() => setHoveredBlock(null)}
                        onFocus={() => setHoveredBlock(shape.name)}
                        onClick={() => {
                          const next = isSelected ? '__all__' : shape.name;
                          setBlockFilter(next);
                          setPanchayatFilter('__all__');
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            const next = isSelected ? '__all__' : shape.name;
                            setBlockFilter(next);
                            setPanchayatFilter('__all__');
                          }
                        }}
                        className="cursor-pointer outline-none"
                      >
                        <path
                          d={shape.path}
                          fill={fill}
                          stroke={isSelected || isHover ? 'var(--color-portal-navy)' : 'var(--color-background-primary-default)'}
                          strokeWidth={isSelected || isHover ? 3 : 2}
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
                  {blockMetrics.map((b) => {
                    const selected = blockFilter === b.name;
                    return (
                      <button
                        key={b.name}
                        type="button"
                        onClick={() => {
                          setBlockFilter(selected ? '__all__' : b.name);
                          setPanchayatFilter('__all__');
                        }}
                        className={cx(
                          'cursor-pointer border px-2.5 py-1 text-caption-1-semibold transition-colors',
                          selected
                            ? 'border-portal-active bg-portal-active text-portal-navy-foreground'
                            : 'border-border-button-default bg-background-secondary-default text-text-primary hover:border-portal-active hover:text-portal-active',
                        )}
                      >
                        {isHi ? b.nameHi || b.name : b.name} ({b.projects})
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Panel 2: Development Sector-wise Hexagon Mosaic (click toggles inline filter!) */}
            <div className="flex flex-col overflow-hidden border border-border-button-default bg-background-primary-default shadow-xs">
              <div className="flex items-center justify-between gap-2 bg-portal-panel-header px-5 py-3 text-portal-panel-header-text">
                <h2 className="text-body-medium font-semibold">
                  {isHi ? 'CSR व्यय : विकास क्षेत्र-वार' : 'CSR Spent: Development Sector-wise'}
                </h2>
                <Link href="/impact" className="text-caption-1-medium text-white/90 underline-offset-2 hover:underline">
                  {isHi ? 'डैशबोर्ड →' : 'Full Analytics →'}
                </Link>
              </div>
              <div className="flex flex-1 flex-col justify-between gap-4 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-caption-1-medium text-text-secondary">
                  <span>{isHi ? 'अनुसूची VII (क्लिक कर फ़िल्टर करें)' : 'Schedule VII Sectors (click to filter)'}</span>
                  <span className="font-medium text-text-primary">
                    {activeSectorMeta
                      ? `${t.tax.sectors[activeSectorMeta.sector].label}: ${activeSectorMeta.projects} ${isHi ? 'परियोजनाएँ' : 'projects'} · ${formatINRCompact(activeSectorMeta.amount)}`
                      : isHi ? 'क्षेत्र चुनें' : 'Select or hover a sector'}
                  </span>
                </div>

                <div className="mx-auto grid max-w-[460px] grid-cols-3 gap-2.5 py-2">
                  {sectorMetrics.map((s) => {
                    const meta = SECTOR_SHORT[s.sector];
                    const selected = sectorFilter === s.sector;
                    return (
                      <button
                        key={s.sector}
                        type="button"
                        onMouseEnter={() => setHoveredSector(s.sector)}
                        onMouseLeave={() => setHoveredSector(null)}
                        onFocus={() => setHoveredSector(s.sector)}
                        onClick={() => setSectorFilter(selected ? '__all__' : s.sector)}
                        style={{clipPath: 'polygon(25% 4%, 75% 4%, 98% 50%, 75% 96%, 25% 96%, 2% 50%)'}}
                        className={cx(
                          'flex aspect-[1.15] cursor-pointer flex-col items-center justify-center px-3 py-2 text-center transition-transform hover:scale-105 focus-visible:outline-none',
                          selected ? 'bg-portal-navy text-portal-navy-foreground' : HEX_STYLE[meta.tone],
                        )}
                      >
                        <span className="line-clamp-2 text-caption-1-semibold leading-tight">
                          {isHi ? meta.hi : meta.en}
                        </span>
                        <span className="mt-0.5 font-mono text-[11px] opacity-90 tabular-nums">
                          {s.projects}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Panel 3: Top Blocks Vertical Bar Chart */}
            <div className="flex flex-col overflow-hidden border border-border-button-default bg-background-primary-default shadow-xs">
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
                        borderRadius: 0,
                        fontSize: 12,
                      }}
                    />
                    <Bar
                      dataKey="value"
                      radius={0}
                      cursor="pointer"
                      onClick={(d: unknown) => {
                        const b = (d as {payload?: {block?: string}})?.payload?.block;
                        if (b) {
                          setBlockFilter(blockFilter === b ? '__all__' : b);
                          setPanchayatFilter('__all__');
                        }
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

            {/* Panel 4: Top CSR Partners Horizontal Bar Chart */}
            <div className="flex flex-col overflow-hidden border border-border-button-default bg-background-primary-default shadow-xs">
              <div className="bg-portal-panel-header px-5 py-3 text-portal-panel-header-text">
                <h2 className="text-body-medium font-semibold">
                  {isHi ? 'प्रमुख CSR साझेदार (रामगढ़)' : 'Top CSR Partners in Ramgarh'}
                </h2>
              </div>
              <div className="h-[320px] w-full p-4">
                {partnerBarData.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-body-2-regular text-text-secondary">
                    {isHi ? 'चयनित फ़िल्टर के लिए कोई साझेदार व्यय दर्ज नहीं है।' : 'No partner commitments match the selected filters.'}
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
                          borderRadius: 0,
                          fontSize: 12,
                        }}
                      />
                      <Bar
                        dataKey="value"
                        radius={0}
                        cursor="pointer"
                        onClick={(d: unknown) => {
                          const id = (d as {payload?: {id?: string}})?.payload?.id;
                          if (id) setOrgFilter(orgFilter === id ? '__all__' : id);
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
