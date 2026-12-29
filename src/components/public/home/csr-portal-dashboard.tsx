'use client';

import {useEffect, useMemo, useRef, useState} from 'react';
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
  RiArrowRightLine,
  RiArrowRightUpLine,
  RiArrowUpSLine,
  RiBuilding2Line,
  RiCloseLine,
  RiExternalLinkLine,
  RiFilter3Line,
  RiFocus3Line,
  RiFundsLine,
  RiGroupLine,
  RiLayoutGridLine,
  RiMapPin2Line,
  RiRestartLine,
} from '@remixicon/react';
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {SearchField} from '@/components/base/search-field/search-field';
import {Select, SelectItem} from '@/components/base/select/select';
import type {Locale} from '@/lib/i18n/config';
import type {Dict} from '@/lib/i18n/dictionaries';
import {useLocale, useT} from '@/lib/i18n/client';
import {ListPagination, usePagedList} from '@/components/ui/list-pagination';
import {formatINRCompact, formatNumber} from '@/lib/format';
import {amountOn, moneyBasis, type MoneyBasis} from '@/lib/money-basis';
import {READINESS, SECTORS, type ProjectStatus, type Sector} from '@/server/db/schema';
import type {PublicProjectRow, getPublicStats} from '@/server/services/public';
import {coverSrc, SectorBadge as IllustrationSectorBadge} from '@/components/illustrations';
import type {VerifiedPartnerOrg} from './partner-logos-marquee';
import {districtShape} from '@/components/map/block-shapes';
import {cx} from '@/utils/cx';

type HomeStats = Awaited<ReturnType<typeof getPublicStats>>;
type MapMetricMode = 'spend' | 'projects' | 'beneficiaries';

const BASIS_LABEL: Record<MoneyBasis, {en: string; hi: string; noteEn: string; noteHi: string}> = {
  verified: {en: 'CSR Spent', hi: 'CSR व्यय', noteEn: 'Verified CSR Spent (INR)', noteHi: 'सत्यापित CSR व्यय'},
  commit: {en: 'CSR Committed', hi: 'प्रतिबद्ध CSR', noteEn: 'Committed CSR (INR)', noteHi: 'प्रतिबद्ध CSR राशि'},
  estimated: {en: 'Estimated Cost', hi: 'अनुमानित लागत', noteEn: 'Estimated Outlay (INR)', noteHi: 'अनुमानित राशि'},
};

const CHART_PALETTE = ['#2f8f4e', '#9ab858', '#ea7929', '#d8b74b', '#1b5e3b', '#4caf70'];

/** The district's real block boundaries, drawn 420 units wide. */
const DISTRICT = districtShape(420, 6);

const SECTOR_SHORT: Record<
  Sector,
  {en: string; hi: string; btnClass: string; badgeClass: string}
> = {
  EDUCATION: {
    en: 'Education',
    hi: 'शिक्षा',
    btnClass: 'bg-[#1b5e3b] border-[#164e32] text-white hover:bg-[#164e32]',
    badgeClass: 'bg-white/20 text-white',
  },
  HEALTHCARE: {
    en: 'Healthcare',
    hi: 'स्वास्थ्य',
    btnClass: 'bg-[#e11d48] border-[#be123c] text-white hover:bg-[#be123c]',
    badgeClass: 'bg-white/20 text-white',
  },
  NUTRITION: {
    en: 'Nutrition',
    hi: 'पोषण',
    btnClass: 'bg-[#ea580c] border-[#c2410c] text-white hover:bg-[#c2410c]',
    badgeClass: 'bg-white/20 text-white',
  },
  WATER_SANITATION: {
    en: 'Water & Sanitation',
    hi: 'जल एवं स्वच्छता',
    btnClass: 'bg-[#0891b2] border-[#0e7490] text-white hover:bg-[#0e7490]',
    badgeClass: 'bg-white/20 text-white',
  },
  ENVIRONMENT: {
    en: 'Environment',
    hi: 'पर्यावरण',
    btnClass: 'bg-[#15803d] border-[#166534] text-white hover:bg-[#166534]',
    badgeClass: 'bg-white/20 text-white',
  },
  LIVELIHOODS: {
    en: 'Livelihoods',
    hi: 'आजीविका',
    btnClass: 'bg-[#ca8a04] border-[#a16207] text-white hover:bg-[#a16207]',
    badgeClass: 'bg-white/20 text-white',
  },
  WOMEN_EMPOWERMENT: {
    en: 'Women Empowerment',
    hi: 'महिला सशक्तिकरण',
    btnClass: 'bg-[#9333ea] border-[#7e22ce] text-white hover:bg-[#7e22ce]',
    badgeClass: 'bg-white/20 text-white',
  },
  SPORTS: {
    en: 'Sports',
    hi: 'खेल',
    btnClass: 'bg-[#4f46e5] border-[#4338ca] text-white hover:bg-[#4338ca]',
    badgeClass: 'bg-white/20 text-white',
  },
  RURAL_DEVELOPMENT: {
    en: 'Rural Development',
    hi: 'ग्रामीण विकास',
    btnClass: 'bg-[#0f766e] border-[#115e59] text-white hover:bg-[#115e59]',
    badgeClass: 'bg-white/20 text-white',
  },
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

/** Keep hover highlight briefly after pointer leave so moving between tiles does not flash empty state. */
function useDelayedHover<T>(delayMs = 80) {
  const [value, setValue] = useState<T | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setHover = (next: T | null) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (next !== null) {
      setValue(next);
      return;
    }
    timerRef.current = setTimeout(() => {
      setValue(null);
      timerRef.current = null;
    }, delayMs);
  };

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  return [value, setHover] as const;
}

function fmtInrTick(v: number) {
  if (v >= 1e7) return `₹${(v / 1e7).toFixed(1)}Cr`;
  if (v >= 1e5) return `₹${(v / 1e5).toFixed(1)}L`;
  if (v >= 1e3) return `₹${(v / 1e3).toFixed(0)}k`;
  return `₹${v}`;
}

function ChartTooltipCard({
  active,
  payload,
  label,
  totalValue,
  hint,
}: {
  active?: boolean;
  payload?: Array<{name?: string; value?: number; color?: string; payload?: {fullName?: string; projects?: number; beneficiaries?: number}}>;
  label?: string;
  totalValue: number;
  hint: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const first = payload[0]!;
  const title = first.payload?.fullName ?? label ?? '';
  const projects = first.payload?.projects;
  const beneficiaries = first.payload?.beneficiaries;

  return (
    <div className="min-w-[200px] border border-border-button-default bg-background-primary-default p-3 shadow-lg">
      <div className="border-b border-separator-border pb-1.5 text-body-2-semibold text-text-primary">{title}</div>
      <div className="mt-2 flex flex-col gap-1">
        {payload.map((entry, idx) => {
          const val = Number(entry.value ?? 0);
          const pct = totalValue > 0 && payload.length === 1 ? Math.round((val / totalValue) * 100) : null;
          return (
            <div key={idx} className="flex items-center justify-between gap-4 text-caption-1-medium">
              <span className="inline-flex items-center gap-1.5 text-text-secondary">
                <span className="size-2 shrink-0" style={{backgroundColor: entry.color ?? '#1484a6'}} />
                <span>{entry.name || 'Outlay / Spend'}</span>
              </span>
              <span className="font-mono font-semibold text-text-primary tabular-nums">
                {formatINRCompact(val)}
                {pct !== null ? ` (${pct}%)` : ''}
              </span>
            </div>
          );
        })}
        {typeof projects === 'number' ? (
          <div className="flex items-center justify-between gap-4 text-caption-1-regular text-text-secondary">
            <span>Projects</span>
            <span className="font-mono font-medium text-text-primary tabular-nums">{formatNumber(projects)}</span>
          </div>
        ) : null}
        {typeof beneficiaries === 'number' && beneficiaries > 0 ? (
          <div className="flex items-center justify-between gap-4 text-caption-1-regular text-text-secondary">
            <span>Beneficiaries</span>
            <span className="font-mono font-medium text-text-primary tabular-nums">{formatNumber(beneficiaries)}</span>
          </div>
        ) : null}
      </div>
      <div className="mt-2 border-t border-separator-border pt-1.5 text-[11px] font-medium text-portal-active">{hint}</div>
    </div>
  );
}

/**
 * FY tabs + full interactive filter bar + interactive KPI strip + Ramgarh 6-block spotlight map +
 * Sector hexagon mosaic + Bar charts + Live matching project preview.
 */
export function CsrPortalDashboard({
  rows,
  stats,
  partners,
  t: propT,
  locale: propLocale,
}: {
  rows: PublicProjectRow[];
  stats: HomeStats;
  partners: VerifiedPartnerOrg[];
  t: Dict;
  locale: Locale;
}) {
  const ctxLocale = useLocale();
  const ctxT = useT();
  const locale = ctxLocale || propLocale;
  const t = ctxT || propT;
  const isHi = locale === 'hi';

  const fys = useMemo(() => {
    const discovered = [...new Set(rows.map((r) => r.fy).filter((x): x is string => Boolean(x)))].sort().reverse();
    return discovered.length > 0 ? discovered : ['2026-27', '2025-26'];
  }, [rows]);

  const [selectedTab, setSelectedTab] = useState<string>('ALL');
  const [showMoreFilters, setShowMoreFilters] = useState<boolean>(false);
  const [mapMetric, setMapMetric] = useState<MapMetricMode>('spend');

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

  // Rich interactive hover states
  const [hoveredBlock, setHoveredBlock] = useDelayedHover<string>();
  const [hoveredSector, setHoveredSector] = useDelayedHover<Sector>();
  const [hoveredBlockBar, setHoveredBlockBar] = useDelayedHover<number>(40);
  const [hoveredPartnerBar, setHoveredPartnerBar] = useDelayedHover<number>(40);
  const [hoveredProjectId, setHoveredProjectId] = useDelayedHover<string>();

  const departments = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of rows) m.set(r.departmentId, r.departmentName);
    return [...m.entries()].map(([id, name]) => ({id, name})).sort((a, b) => a.name.localeCompare(b.name));
  }, [rows]);

  const statusesPresent = useMemo(() => [...new Set(rows.map((r) => r.status))], [rows]);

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

  const basis = useMemo(() => moneyBasis(activeRows), [activeRows]);
  const basisLabel = isHi ? BASIS_LABEL[basis].hi : BASIS_LABEL[basis].en;

  const kpis = useMemo(() => {
    const partnerSet = new Set<string>();
    let sanctioned = 0;
    let verified = 0;
    let committed = 0;
    let estimated = 0;
    let beneficiaries = 0;
    let completed = 0;
    let implementing = 0;
    const blockSet = new Set<string>();
    const sectorSet = new Set<string>();

    for (const r of activeRows) {
      for (const oid of r.partnerOrgIds) partnerSet.add(oid);
      sanctioned += r.approvedBudget ?? 0;
      verified += r.fin.verified;
      committed += r.fin.commit;
      estimated += r.estimatedBudget;
      beneficiaries += r.targetBeneficiaries ?? 0;
      if (r.status === 'COMPLETED' || r.status === 'CLOSED') completed += 1;
      if (r.status === 'IMPLEMENTATION' || r.status === 'DELAYED') implementing += 1;
      blockSet.add(r.blockName);
      sectorSet.add(r.sector);
    }
    const corporateCount = partners.filter((p) => p.kind === 'CORPORATE').length;
    const agencyCount = partners.filter((p) => p.kind === 'IMPLEMENTING_AGENCY').length;

    return {
      partners: partnerSet.size > 0 ? partnerSet.size : activeChips.length === 0 ? partners.length : 0,
      corporateCount,
      agencyCount,
      sanctioned,
      verified,
      committed,
      estimated,
      beneficiaries,
      completed,
      implementing,
      openSeeking: Math.max(0, activeRows.length - completed - implementing),
      blocks: blockSet.size,
      projects: activeRows.length,
      sectors: sectorSet.size,
    };
  }, [activeRows, partners, activeChips.length]);

  const blockMetrics = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        nameHi: string | null;
        projects: number;
        spendValue: number;
        beneficiaries: number;
        sectorCounts: Map<Sector, number>;
      }
    >();
    for (const b of stats.byBlock) {
      map.set(b.name, {
        name: b.name,
        nameHi: b.nameHi,
        projects: 0,
        spendValue: 0,
        beneficiaries: 0,
        sectorCounts: new Map(),
      });
    }
    for (const r of activeRows) {
      const cur = map.get(r.blockName) ?? {
        name: r.blockName,
        nameHi: r.blockNameHi,
        projects: 0,
        spendValue: 0,
        beneficiaries: 0,
        sectorCounts: new Map(),
      };
      cur.projects += 1;
      cur.spendValue += amountOn(basis, r);
      cur.beneficiaries += r.targetBeneficiaries ?? 0;
      cur.sectorCounts.set(r.sector, (cur.sectorCounts.get(r.sector) ?? 0) + 1);
      map.set(r.blockName, cur);
    }
    return [...map.values()]
      .map((item) => {
        const topSectorEntry = [...item.sectorCounts.entries()].sort((a, b) => b[1] - a[1])[0];
        return {
          ...item,
          topSector: topSectorEntry?.[0] ?? null,
        };
      })
      .sort((a, b) => (b.spendValue || b.projects) - (a.spendValue || a.projects));
  }, [stats.byBlock, activeRows, basis]);

  const maxBlockValue = useMemo(() => {
    if (mapMetric === 'projects') return Math.max(1, ...blockMetrics.map((b) => b.projects));
    if (mapMetric === 'beneficiaries') return Math.max(1, ...blockMetrics.map((b) => b.beneficiaries));
    return Math.max(1, ...blockMetrics.map((b) => b.spendValue || b.projects));
  }, [blockMetrics, mapMetric]);

  const sectorMetrics = useMemo(() => {
    const map = new Map<Sector, {projects: number; amount: number; beneficiaries: number}>();
    for (const s of SECTORS) map.set(s, {projects: 0, amount: 0, beneficiaries: 0});
    for (const r of activeRows) {
      const cur = map.get(r.sector) ?? {projects: 0, amount: 0, beneficiaries: 0};
      cur.projects += 1;
      cur.amount += amountOn(basis, r);
      cur.beneficiaries += r.targetBeneficiaries ?? 0;
      map.set(r.sector, cur);
    }
    return SECTORS.map((s) => ({sector: s, ...(map.get(s) ?? {projects: 0, amount: 0, beneficiaries: 0})}));
  }, [activeRows, basis]);

  const totalSectorAmount = useMemo(
    () => Math.max(1, sectorMetrics.reduce((sum, s) => sum + s.amount, 0)),
    [sectorMetrics],
  );

  const blockBarData = useMemo(
    () =>
      blockMetrics.map((b) => ({
        block: b.name,
        label: isHi ? b.nameHi || b.name : b.name,
        value: b.spendValue,
        projects: b.projects,
        beneficiaries: b.beneficiaries,
      })),
    [blockMetrics, isHi],
  );

  const totalBlockChartValue = useMemo(
    () => blockBarData.reduce((s, b) => s + b.value, 0),
    [blockBarData],
  );

  /** Without a single partner on any project, the partner chart has nothing to show under any filter. */
  const hasPartnerProjects = useMemo(() => {
    const known = new Set(partners.map((p) => p.id));
    return rows.some((r) => r.partnerOrgIds.some((id) => known.has(id)));
  }, [rows, partners]);

  const partnerBarData = useMemo(() => {
    const nameMap = new Map(partners.map((p) => [p.id, p.name]));
    const totals = new Map<string, {id: string; name: string; value: number; projects: number; beneficiaries: number}>();

    for (const r of activeRows) {
      if (r.partnerOrgIds.length === 0) continue;
      const amt = amountOn(basis, r);
      const share = amt / r.partnerOrgIds.length;
      for (const oid of r.partnerOrgIds) {
        const name = nameMap.get(oid);
        if (!name) continue;
        const cur = totals.get(oid) ?? {id: oid, name, value: 0, projects: 0, beneficiaries: 0};
        cur.value += share;
        cur.projects += 1;
        cur.beneficiaries += r.targetBeneficiaries ?? 0;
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
        beneficiaries: x.beneficiaries,
      }));
  }, [activeRows, partners, basis]);

  const totalPartnerChartValue = useMemo(
    () => partnerBarData.reduce((s, p) => s + p.value, 0),
    [partnerBarData],
  );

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

  const hoveredProject = hoveredProjectId ? activeRows.find((r) => r.id === hoveredProjectId) ?? null : null;
  const effectiveHoveredBlock = hoveredBlock ?? hoveredProject?.blockName ?? null;
  const effectiveHoveredSector = hoveredSector ?? hoveredProject?.sector ?? null;

  const activeBlockMeta = effectiveHoveredBlock
    ? blockMetrics.find((b) => b.name === effectiveHoveredBlock)
    : blockFilter !== '__all__'
      ? blockMetrics.find((b) => b.name === blockFilter)
      : null;

  const activeSectorMeta = effectiveHoveredSector
    ? sectorMetrics.find((s) => s.sector === effectiveHoveredSector)
    : sectorFilter !== '__all__'
      ? sectorMetrics.find((s) => s.sector === sectorFilter)
      : null;
  const sectorIdleAmount = sectorMetrics.reduce((sum, s) => sum + s.amount, 0);
  const sectorIdleProjects = sectorMetrics.reduce((sum, s) => sum + s.projects, 0);
  const blockIdleSpend = blockMetrics.reduce((sum, b) => sum + b.spendValue, 0);
  const blockIdleProjects = blockMetrics.reduce((sum, b) => sum + b.projects, 0);
  const blockIdleBeneficiaries = blockMetrics.reduce((sum, b) => sum + b.beneficiaries, 0);

  const tabs = useMemo(
    () => [
      {id: 'ALL', label: isHi ? 'सभी वर्ष' : 'All Years', count: nonFyRows.length},
      ...fys.map((fy) => ({
        id: fy,
        label: isHi ? `वित्त वर्ष ${fy}` : `FY ${fy}`,
        count: nonFyRows.filter((r) => r.fy === fy).length,
      })),
      {id: 'COMPARATIVE', label: isHi ? 'तुलनात्मक' : 'Comparative', count: null as number | null},
    ],
    [fys, isHi, nonFyRows],
  );

  const spotlightSorted = useMemo(
    () => [...activeRows].sort((a, b) => amountOn(basis, b) - amountOn(basis, a) || b.estimatedBudget - a.estimatedBudget),
    [activeRows, basis],
  );
  const spotlightPaged = usePagedList(spotlightSorted, 6);
  const spotlightRows = spotlightPaged.items;

  const animKey = `${selectedTab}-${activeChips.length}-${activeRows.length}`;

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
                    'group relative inline-flex cursor-pointer items-center gap-2 px-4 py-3.5 text-body-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
                    selected
                      ? 'border-b-2 border-portal-active font-semibold text-portal-active'
                      : 'text-text-secondary hover:bg-portal-surface-tint hover:text-text-primary',
                  )}
                >
                  <span>{tab.label}</span>
                  {tab.count !== null ? (
                    <span
                      className={cx(
                        'px-1.5 py-0.5 font-mono text-[11px] tabular-nums transition-colors',
                        selected
                          ? 'bg-portal-active/15 text-portal-active'
                          : 'bg-background-secondary-default text-text-tertiary group-hover:text-text-primary',
                      )}
                    >
                      {tab.count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          <span className="hidden shrink-0 items-center gap-1.5 text-caption-1-medium text-text-tertiary md:inline-flex">
            <RiFocus3Line className="size-3.5 text-portal-active" aria-hidden="true" />
            <span>{isHi ? 'किसी भी चार्ट, प्रखंड या क्षेत्र पर होवर/क्लिक करें' : 'Hover or click any block, sector, bar, or tile to drill down'}</span>
          </span>
        </div>
      </div>

      {/* Interactive 6-Column KPI Strip with Rich Hover Breakdown */}
      <div className="relative z-20 overflow-visible border-b border-separator-border bg-background-primary-default">
        <div className="mx-auto grid w-full max-w-[1280px] grid-cols-2 divide-y divide-separator-border overflow-visible px-4 py-3 sm:grid-cols-3 sm:divide-y-0 sm:px-6 lg:grid-cols-6 lg:divide-x">
          {/* KPI 1: all CSR money received so far. It belongs to the whole district, so the filters do not change it. */}
          <Link
            href="/impact"
            className="group relative flex min-w-0 flex-col items-center justify-center gap-1 px-2.5 py-3 text-center transition-all duration-200 hover:bg-portal-surface-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <span className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-portal-active transition-transform duration-200 group-hover:scale-x-100" />
            <span className="inline-flex items-center gap-1 text-caption-1-semibold uppercase tracking-wide text-text-tertiary group-hover:text-portal-active">
              <RiFundsLine className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{isHi ? 'कुल CSR राशि' : 'Total CSR Amount'}</span>
            </span>
            <strong className="animate-number-fade whitespace-nowrap font-mono text-2xl font-bold text-portal-kpi-accent tabular-nums">
              {formatINRCompact(stats.fundTillDate ?? kpis.committed)}
            </strong>
            <span className="text-caption-1-medium text-text-secondary">
              {stats.fundTillDate === null ? (isHi ? BASIS_LABEL.commit.noteHi : BASIS_LABEL.commit.noteEn) : isHi ? 'अब तक प्राप्त' : 'Received till date'}
            </span>
            <div className="pointer-events-none invisible absolute top-full left-0 z-30 mt-1 w-60 max-w-[min(15rem,calc(100vw-2rem))] border border-border-button-default bg-background-primary-default p-2.5 text-start opacity-0 shadow-lg transition-opacity duration-150 group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100 sm:left-1/2 sm:-translate-x-1/2">
              <div className="text-caption-1-semibold text-text-primary">{isHi ? 'अलग-अलग वित्तीय श्रेणियाँ' : 'Separate Financial Measures'}</div>
              <div className="mt-1 flex justify-between text-caption-1-regular text-text-secondary">
                <span>Total Outlay</span>
                <span className="font-mono font-semibold text-text-primary">{formatINRCompact(kpis.estimated)}</span>
              </div>
              <div className="flex justify-between text-caption-1-regular text-text-secondary">
                <span>CSR Committed</span>
                <span className="font-mono font-semibold text-text-primary">{formatINRCompact(kpis.committed)}</span>
              </div>
              <div className="flex justify-between text-caption-1-regular text-text-secondary">
                <span>CSR Spent</span>
                <span className="font-mono font-semibold text-portal-kpi-accent">{formatINRCompact(kpis.verified)}</span>
              </div>
              <div className="mt-1.5 border-t border-separator-border pt-1 text-[11px] font-medium text-portal-active">
                {isHi ? 'प्रभाव डैशबोर्ड खोलें →' : 'Open FY & impact analytics →'}
              </div>
            </div>
          </Link>

          {/* KPI 2: money sanctioned to the projects in view */}
          <Link
            href="/impact"
            className="group relative flex min-w-0 flex-col items-center justify-center gap-1 px-2.5 py-3 text-center transition-all duration-200 hover:bg-portal-surface-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <span className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-portal-active transition-transform duration-200 group-hover:scale-x-100" />
            <span className="inline-flex items-center gap-1 text-caption-1-semibold uppercase tracking-wide text-text-tertiary group-hover:text-portal-active">
              <RiFundsLine className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{isHi ? 'कुल स्वीकृत राशि' : 'Total Sanctioned Amount'}</span>
            </span>
            <strong key={`f-${animKey}`} className="animate-number-fade whitespace-nowrap font-mono text-2xl font-bold text-portal-kpi-accent tabular-nums">
              {formatINRCompact(kpis.sanctioned)}
            </strong>
            <span className="text-caption-1-medium text-text-secondary">
              {isHi ? 'परियोजनाओं के लिए स्वीकृत' : 'Sanctioned for projects'}
            </span>
          </Link>

          {/* KPI 3: Total Beneficiaries */}
          <Link
            href="/success-stories"
            className="group relative flex min-w-0 flex-col items-center justify-center gap-1 px-2.5 py-3 text-center transition-all duration-200 hover:bg-portal-surface-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <span className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-portal-active transition-transform duration-200 group-hover:scale-x-100" />
            <span className="inline-flex items-center gap-1 text-caption-1-semibold uppercase tracking-wide text-text-tertiary group-hover:text-portal-active">
              <RiGroupLine className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{isHi ? 'कुल लाभार्थी' : 'Total Beneficiaries'}</span>
            </span>
            <strong key={`ben-${animKey}`} className="animate-number-fade whitespace-nowrap font-mono text-2xl font-bold text-portal-kpi-accent tabular-nums">
              {formatNumber(kpis.beneficiaries)}
            </strong>
            <span className="text-caption-1-medium text-text-secondary">
              {isHi ? 'लाभान्वित नागरिक' : 'Citizens Reached'}
            </span>
          </Link>

          {/* KPI 4: Total Projects & Blocks */}
          <Link
            href={projectsHref}
            className="group relative flex min-w-0 flex-col items-center justify-center gap-1 px-2.5 py-3 text-center transition-all duration-200 hover:bg-portal-surface-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <span className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-portal-active transition-transform duration-200 group-hover:scale-x-100" />
            <span className="inline-flex items-center gap-1 text-caption-1-semibold uppercase tracking-wide text-text-tertiary group-hover:text-portal-active">
              <RiMapPin2Line className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{formatNumber(kpis.blocks)} / 6 {isHi ? 'प्रखंड' : 'Blocks'}</span>
            </span>
            <strong key={`pr-${animKey}`} className="animate-number-fade whitespace-nowrap font-mono text-2xl font-bold text-portal-kpi-accent tabular-nums">
              {formatNumber(kpis.projects)}
            </strong>
            <span className="text-caption-1-medium text-text-secondary">
              {isHi ? 'कुल CSR परियोजनाएँ' : 'Total No. of CSR Projects'}
            </span>
            <div className="pointer-events-none invisible absolute top-full end-0 lg:start-1/2 lg:end-auto z-30 mt-1 w-56 max-w-[min(14rem,calc(100vw-2rem))] lg:-translate-x-1/2 border border-border-button-default bg-background-primary-default p-2.5 text-start opacity-0 shadow-lg transition-opacity duration-150 group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100">
              <div className="text-caption-1-semibold text-text-primary">{isHi ? 'अवस्था विभाजन' : 'Stage Breakdown'}</div>
              <div className="mt-1 flex justify-between text-caption-1-regular text-text-secondary">
                <span>Seeking / Partnership</span>
                <span className="font-mono font-semibold text-text-primary">{kpis.openSeeking}</span>
              </div>
              <div className="flex justify-between text-caption-1-regular text-text-secondary">
                <span>Under Implementation</span>
                <span className="font-mono font-semibold text-text-primary">{kpis.implementing}</span>
              </div>
              <div className="flex justify-between text-caption-1-regular text-text-secondary">
                <span>Completed / Closed</span>
                <span className="font-mono font-semibold text-portal-kpi-accent">{kpis.completed}</span>
              </div>
              <div className="mt-1.5 border-t border-separator-border pt-1 text-[11px] font-medium text-portal-active">
                {isHi ? 'परियोजना सूची खोलें →' : 'Open project register →'}
              </div>
            </div>
          </Link>

          {/* KPI 5: Sectors (renamed from Schedule VII) */}
          <a
            href="#ramgarh-sector-mosaic"
            className="group relative flex min-w-0 flex-col items-center justify-center gap-1 px-2.5 py-3 text-center transition-all duration-200 hover:bg-portal-surface-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <span className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-portal-active transition-transform duration-200 group-hover:scale-x-100" />
            <span className="inline-flex items-center gap-1 text-caption-1-semibold uppercase tracking-wide text-text-tertiary group-hover:text-portal-active">
              <RiLayoutGridLine className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{isHi ? 'क्षेत्र' : 'Sectors'}</span>
            </span>
            <strong key={`s-${animKey}`} className="animate-number-fade whitespace-nowrap font-mono text-2xl font-bold text-portal-kpi-accent tabular-nums">
              {formatNumber(kpis.sectors)}
            </strong>
            <span className="text-caption-1-medium text-text-secondary">
              {isHi ? 'विकास क्षेत्र' : 'Development Sectors'}
            </span>
            <div className="pointer-events-none invisible absolute top-full left-1/2 z-30 mt-1 w-60 max-w-[min(15rem,calc(100vw-2rem))] -translate-x-1/2 border border-border-button-default bg-background-primary-default p-2.5 text-start opacity-0 shadow-lg transition-opacity duration-150 group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100">
              <div className="text-caption-1-semibold text-text-primary">{isHi ? 'प्रमुख विकास क्षेत्र' : 'Top Active Sectors'}</div>
              {[...sectorMetrics]
                .sort((a, b) => b.projects - a.projects)
                .slice(0, 3)
                .map((s) => (
                  <div key={s.sector} className="mt-1 flex justify-between gap-2 text-caption-1-regular text-text-secondary">
                    <span className="truncate">{t.tax.sectors[s.sector].label}</span>
                    <span className="shrink-0 font-mono font-semibold text-text-primary">{s.projects}</span>
                  </div>
                ))}
              <div className="mt-1.5 border-t border-separator-border pt-1 text-[11px] font-medium text-portal-active">
                {isHi ? 'क्षेत्र बटन देखें ↓' : 'Jump to sectors ↓'}
              </div>
            </div>
          </a>

          {/* KPI 6: Partners */}
          <Link
            href="/partners"
            className="group relative flex min-w-0 flex-col items-center justify-center gap-1 px-2.5 py-3 text-center transition-all duration-200 hover:bg-portal-surface-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <span className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-portal-active transition-transform duration-200 group-hover:scale-x-100" />
            <span className="inline-flex items-center gap-1 text-caption-1-semibold uppercase tracking-wide text-text-tertiary group-hover:text-portal-active">
              <RiBuilding2Line className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{isHi ? 'साझेदार' : 'Partners'}</span>
            </span>
            <strong key={`p-${animKey}`} className="animate-number-fade whitespace-nowrap font-mono text-2xl font-bold text-portal-kpi-accent tabular-nums">
              {formatNumber(kpis.partners)}
            </strong>
            <span className="text-caption-1-medium text-text-secondary">
              {isHi ? 'CSR साझेदार संस्थाएँ' : 'CSR Partners & Agencies'}
            </span>
            <div className="pointer-events-none invisible absolute top-full right-0 z-30 mt-1 w-56 max-w-[min(14rem,calc(100vw-2rem))] border border-border-button-default bg-background-primary-default p-2.5 text-start opacity-0 shadow-lg transition-opacity duration-150 group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100">
              <div className="text-caption-1-semibold text-text-primary">{isHi ? 'पंजीकृत संस्थाएँ' : 'Verified Organization Mix'}</div>
              <div className="mt-1 flex justify-between text-caption-1-regular text-text-secondary">
                <span>Corporates</span>
                <span className="font-mono font-semibold text-text-primary">{kpis.corporateCount}</span>
              </div>
              <div className="flex justify-between text-caption-1-regular text-text-secondary">
                <span>Implementing Agencies</span>
                <span className="font-mono font-semibold text-text-primary">{kpis.agencyCount}</span>
              </div>
              <div className="mt-1.5 border-t border-separator-border pt-1 text-[11px] font-medium text-portal-active">
                {isHi ? 'साझेदार सूची खोलें →' : 'Open verified partners →'}
              </div>
            </div>
          </Link>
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
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div className="min-w-0 sm:col-span-2">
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
                  label={isHi ? 'विकास क्षेत्र' : 'Sectors'}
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
                      className="inline-flex cursor-pointer items-center gap-1 border border-border-button-default bg-portal-surface-tint px-2.5 py-1 text-caption-1-semibold text-text-primary transition-colors hover:border-portal-active hover:bg-background-secondary-default"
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
                        cursor={{fill: 'var(--color-portal-surface-tint)'}}
                        content={<ChartTooltipCard totalValue={0} hint={isHi ? 'वित्तीय वर्षवार तुलना' : 'FY-by-FY CSR comparison'} />}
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
            {/* Panel 1: Interactive District Block Choropleth Map with Spotlight Hover & Floating Card */}
            <div
              id="ramgarh-block-map"
              className="flex flex-col overflow-hidden border border-border-button-default bg-background-primary-default shadow-xs transition-shadow hover:shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 bg-portal-panel-header px-5 py-3 text-portal-panel-header-text">
                <h2 className="text-body-medium font-semibold">
                  {isHi ? `${basisLabel} : प्रखंड-वार वितरण (रामगढ़)` : `${basisLabel}: Block Distribution (Ramgarh)`}
                </h2>
                <div className="flex items-center gap-3">
                  <div className="inline-flex border border-white/25 bg-black/15 p-0.5 text-[11px]">
                    {(
                      [
                        {id: 'spend', label: isHi ? 'राशि' : 'Amount'},
                        {id: 'projects', label: isHi ? 'परियोजना' : 'Projects'},
                        {id: 'beneficiaries', label: isHi ? 'लाभार्थी' : 'People'},
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMapMetric(m.id)}
                        className={cx(
                          'cursor-pointer px-2 py-0.5 font-medium transition-colors',
                          mapMetric === m.id ? 'bg-white text-portal-navy' : 'text-white/85 hover:text-white',
                        )}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                  <Link href={blockFilter !== '__all__' ? `/map?block=${encodeURIComponent(blockFilter)}` : '/map'} className="text-caption-1-medium text-white/90 underline-offset-2 hover:underline">
                    {isHi ? 'GIS नक्शा →' : 'Full GIS Map →'}
                  </Link>
                </div>
              </div>

              <div className="relative flex flex-1 flex-col justify-between gap-3 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-caption-1-medium text-text-secondary">
                  <span>{isHi ? 'रामगढ़ ज़िला · 6 प्रखंड (होवर करें या क्लिक कर फ़िल्टर करें)' : 'Ramgarh District · 6 Blocks (hover to inspect, click to filter)'}</span>
                  <div className="inline-flex items-center gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1"><span className="size-2.5 bg-portal-choropleth-low border border-border-button-default" /> Low</span>
                    <span className="inline-flex items-center gap-1"><span className="size-2.5 bg-portal-choropleth-mid" /> Mid</span>
                    <span className="inline-flex items-center gap-1"><span className="size-2.5 bg-portal-choropleth-high" /> High</span>
                    <span className="inline-flex items-center gap-1"><span className="size-2.5 bg-portal-active" /> Selected</span>
                  </div>
                </div>

                {/* Map Stage with Floating Hover Tooltip Card */}
                <div className="relative mx-auto w-full max-w-[460px]">
                  <svg viewBox={`0 0 ${DISTRICT.width} ${DISTRICT.height}`} className="w-full" role="group" aria-label="Ramgarh district 6-block interactive map">
                    <defs>
                      <filter id="ramgarh-block-shadow" x="-12%" y="-12%" width="124%" height="124%">
                        <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#1b5e3b" floodOpacity="0.28" />
                      </filter>
                    </defs>
                    {DISTRICT.blocks.map((shape) => {
                      const m = blockMetrics.find((b) => b.name === shape.name);
                      const metricVal =
                        mapMetric === 'projects'
                          ? (m?.projects ?? 0)
                          : mapMetric === 'beneficiaries'
                            ? (m?.beneficiaries ?? 0)
                            : (m?.spendValue || m?.projects || 0);
                      const score = metricVal / maxBlockValue;
                      const isSelected = blockFilter === shape.name;
                      const fill = isSelected
                        ? 'var(--color-portal-active)'
                        : score >= 0.65
                          ? 'var(--color-portal-choropleth-high)'
                          : score >= 0.28
                            ? 'var(--color-portal-choropleth-mid)'
                            : 'var(--color-portal-choropleth-low)';
                      // The low and mid tints are too light for white text.
                      const darkText = !isSelected && score < 0.65;
                      const isHover = effectiveHoveredBlock === shape.name;
                      const dimOthers = Boolean(effectiveHoveredBlock) && !isHover && !isSelected;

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
                          onBlur={() => setHoveredBlock(null)}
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
                          style={{
                            transformBox: 'fill-box',
                            transformOrigin: 'center',
                            transform: 'scale(1)',
                            opacity: dimOthers ? 0.72 : 1,
                            filter: isHover || isSelected ? 'url(#ramgarh-block-shadow)' : undefined,
                            transition: 'opacity 180ms ease, filter 180ms ease',
                          }}
                          className="cursor-pointer outline-none"
                        >
                          <path
                            d={shape.path}
                            fill={fill}
                            stroke={isSelected || isHover ? 'var(--color-portal-navy)' : 'var(--color-background-primary-default)'}
                            strokeWidth={isSelected || isHover ? 2.6 : 1.6}
                            strokeLinejoin="round"
                          />
                          <text
                            x={shape.labelX}
                            y={shape.labelY - 4}
                            textAnchor="middle"
                            fontSize="11"
                            fontWeight="700"
                            pointerEvents="none"
                            fill={darkText ? 'var(--color-portal-hex-aqua-text)' : 'var(--color-portal-navy-foreground)'}
                          >
                            {isHi ? m?.nameHi || shape.name : shape.name}
                          </text>
                          <text
                            x={shape.labelX}
                            y={shape.labelY + 11}
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight="500"
                            pointerEvents="none"
                            fill={darkText ? 'var(--color-portal-hex-aqua-text)' : 'var(--color-portal-navy-foreground)'}
                          >
                            {mapMetric === 'beneficiaries'
                              ? formatNumber(m?.beneficiaries ?? 0)
                              : mapMetric === 'spend' && (m?.spendValue ?? 0) > 0
                                ? formatINRCompact(m?.spendValue ?? 0)
                                : `${m?.projects ?? 0} ${isHi ? 'परियोजना' : 'proj.'}`}
                          </text>
                        </g>
                      );
                    })}
                    <path d={DISTRICT.outline} fill="none" stroke="var(--color-portal-navy)" strokeWidth={2.4} strokeLinejoin="round" pointerEvents="none" />
                  </svg>
                  <p className="text-end text-caption-1-regular text-text-tertiary">{isHi ? 'सीमाएँ: © OpenStreetMap योगदानकर्ता' : 'Boundaries: © OpenStreetMap contributors'}</p>
                </div>

                {/* Live Block Inspector Card (same layout on hover so the panel does not jump) */}
                <div
                  className={cx(
                    'flex min-h-[5.75rem] flex-wrap items-center justify-between gap-4 border-2 px-4 py-3.5 transition-colors duration-200',
                    activeBlockMeta
                      ? 'border-portal-active bg-portal-surface-tint'
                      : 'border-separator-border bg-background-secondary-default',
                  )}
                  aria-live="polite"
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-headline-medium font-semibold text-text-primary sm:text-title-3-semibold">
                      {activeBlockMeta
                        ? isHi
                          ? activeBlockMeta.nameHi || activeBlockMeta.name
                          : activeBlockMeta.name
                        : isHi
                          ? 'सभी प्रखंड'
                          : 'All blocks'}{' '}
                      {activeBlockMeta?.nameHi && !isHi ? (
                        <span className="text-body-2-regular text-text-tertiary">({activeBlockMeta.nameHi})</span>
                      ) : null}
                    </span>
                    <span className="text-body-2-medium text-text-secondary">
                      {activeBlockMeta
                        ? activeBlockMeta.topSector
                          ? `${isHi ? 'प्रमुख क्षेत्र:' : 'Top sector:'} ${t.tax.sectors[activeBlockMeta.topSector].label}`
                          : isHi
                            ? 'कोई सक्रिय परियोजना नहीं'
                            : 'No projects in current filter'
                        : isHi
                          ? 'होवर या क्लिक कर प्रखंड देखें'
                          : 'Hover or click a block to inspect'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-5 text-end">
                    <div>
                      <div className="font-mono text-headline-medium font-bold text-portal-kpi-accent tabular-nums sm:text-title-3-semibold">
                        {formatINRCompact(activeBlockMeta ? activeBlockMeta.spendValue : blockIdleSpend)}
                      </div>
                      <div className="text-caption-1-medium text-text-tertiary">{basisLabel}</div>
                    </div>
                    <div>
                      <div className="font-mono text-headline-medium font-bold text-text-primary tabular-nums sm:text-title-3-semibold">
                        {activeBlockMeta ? activeBlockMeta.projects : blockIdleProjects}
                      </div>
                      <div className="text-caption-1-medium text-text-tertiary">{isHi ? 'परियोजनाएँ' : 'Projects'}</div>
                    </div>
                    <div>
                      <div className="font-mono text-headline-medium font-bold text-text-primary tabular-nums sm:text-title-3-semibold">
                        {formatNumber(activeBlockMeta ? activeBlockMeta.beneficiaries : blockIdleBeneficiaries)}
                      </div>
                      <div className="text-caption-1-medium text-text-tertiary">{isHi ? 'लाभार्थी' : 'Beneficiaries'}</div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {blockMetrics.map((b) => {
                    const selected = blockFilter === b.name;
                    const hovered = effectiveHoveredBlock === b.name;
                    return (
                      <button
                        key={b.name}
                        type="button"
                        onMouseEnter={() => setHoveredBlock(b.name)}
                        onMouseLeave={() => setHoveredBlock(null)}
                        onClick={() => {
                          setBlockFilter(selected ? '__all__' : b.name);
                          setPanchayatFilter('__all__');
                        }}
                        className={cx(
                          'cursor-pointer border px-3 py-1.5 text-body-2-semibold transition-colors duration-150',
                          selected
                            ? 'border-portal-active bg-portal-active text-portal-navy-foreground'
                            : hovered
                              ? 'border-portal-navy bg-portal-surface-tint text-portal-navy'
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

            {/* Panel 2: Interactive Development Sector Colorful Buttons */}
            <div
              id="ramgarh-sector-mosaic"
              className="flex flex-col overflow-hidden border border-border-button-default bg-background-primary-default shadow-xs transition-shadow hover:shadow-sm"
            >
              <div className="flex items-center justify-between gap-2 bg-portal-panel-header px-5 py-3 text-portal-panel-header-text">
                <h2 className="text-body-medium font-semibold">
                  {isHi ? `${basisLabel} : विकास क्षेत्र-वार` : `${basisLabel}: Development Sector-wise`}
                </h2>
                <Link href="/impact" className="text-caption-1-medium text-white/90 underline-offset-2 hover:underline">
                  {isHi ? 'डैशबोर्ड →' : 'Full Analytics →'}
                </Link>
              </div>
              <div className="flex flex-1 flex-col justify-between gap-4 p-4 sm:p-5">
                <div className="flex min-h-6 flex-wrap items-center justify-between gap-2 text-body-2-medium text-text-secondary">
                  <span>{isHi ? 'विकास क्षेत्र (होवर करें या क्लिक कर फ़िल्टर करें)' : 'Sectors (hover to inspect, click to filter)'}</span>
                  <button
                    type="button"
                    onClick={() => setSectorFilter('__all__')}
                    className={cx(
                      'cursor-pointer text-body-2-semibold text-portal-active hover:underline',
                      sectorFilter === '__all__' && 'invisible pointer-events-none',
                    )}
                    tabIndex={sectorFilter === '__all__' ? -1 : 0}
                    aria-hidden={sectorFilter === '__all__'}
                  >
                    {isHi ? 'फ़िल्टर हटाएँ ×' : 'Clear sector ×'}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2.5 py-1 sm:grid-cols-3">
                  {sectorMetrics.map((s) => {
                    const meta = SECTOR_SHORT[s.sector];
                    const selected = sectorFilter === s.sector;
                    const isHover = effectiveHoveredSector === s.sector;
                    const dimOthers = Boolean(effectiveHoveredSector) && !isHover && !selected;
                    const sharePct = Math.round((s.amount / totalSectorAmount) * 100);
                    return (
                      <button
                        key={s.sector}
                        type="button"
                        aria-pressed={selected}
                        onMouseEnter={() => setHoveredSector(s.sector)}
                        onMouseLeave={() => setHoveredSector(null)}
                        onFocus={() => setHoveredSector(s.sector)}
                        onBlur={() => setHoveredSector(null)}
                        onClick={() => setSectorFilter(selected ? '__all__' : s.sector)}
                        className={cx(
                          'group flex min-h-[6.75rem] cursor-pointer flex-col justify-between gap-2.5 border-2 p-3.5 text-start transition-[background-color,border-color,box-shadow,opacity] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
                          selected
                            ? 'border-portal-navy bg-portal-navy text-portal-navy-foreground shadow-sm'
                            : meta.btnClass,
                          isHover && !selected && 'shadow-sm ring-2 ring-inset ring-white/60',
                          dimOthers && 'opacity-80',
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="flex min-w-0 items-center gap-2 text-body-semibold leading-snug">
                            <IllustrationSectorBadge
                              sector={s.sector}
                              showLabel={false}
                              width={32}
                              height={22}
                              badgeClassName="h-6 w-8"
                            />
                            <span className="min-w-0">{isHi ? meta.hi : meta.en}</span>
                          </span>
                          <span
                            className={cx(
                              'shrink-0 px-2 py-0.5 font-mono text-caption-1-semibold tabular-nums',
                              selected ? 'bg-white/20 text-white' : meta.badgeClass,
                            )}
                          >
                            {s.projects}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 border-t border-white/25 pt-1.5 font-mono text-body-2-semibold text-white tabular-nums">
                          <span>{s.amount > 0 ? formatINRCompact(s.amount) : '₹0'}</span>
                          <span>{sharePct}%</span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Live Sector Insight Bar: always the same structure so hover does not resize the panel */}
                <div
                  className={cx(
                    'flex min-h-[5.75rem] flex-wrap items-center justify-between gap-4 border-2 px-4 py-3.5 transition-colors duration-200',
                    activeSectorMeta
                      ? 'border-portal-active bg-portal-surface-tint'
                      : 'border-separator-border bg-background-secondary-default',
                  )}
                  aria-live="polite"
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-headline-medium font-semibold text-text-primary sm:text-title-3-semibold">
                      {activeSectorMeta
                        ? t.tax.sectors[activeSectorMeta.sector].label
                        : isHi
                          ? 'सभी विकास क्षेत्र'
                          : 'All development sectors'}
                    </span>
                    <span className="text-body-2-medium text-text-secondary">
                      {activeSectorMeta
                        ? `${Math.round((activeSectorMeta.amount / totalSectorAmount) * 100)}% ${isHi ? 'कुल CSR का हिस्सा' : 'of active portfolio outlay'}`
                        : isHi
                          ? 'होवर या क्लिक कर क्षेत्र देखें'
                          : 'Hover or click a sector to inspect'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-5 text-end">
                    <div>
                      <div className="font-mono text-headline-medium font-bold text-portal-kpi-accent tabular-nums sm:text-title-3-semibold">
                        {formatINRCompact(activeSectorMeta ? activeSectorMeta.amount : sectorIdleAmount)}
                      </div>
                      <div className="text-caption-1-medium text-text-tertiary">{isHi ? 'राशि' : 'Outlay'}</div>
                    </div>
                    <div>
                      <div className="font-mono text-headline-medium font-bold text-text-primary tabular-nums sm:text-title-3-semibold">
                        {activeSectorMeta ? activeSectorMeta.projects : sectorIdleProjects}
                      </div>
                      <div className="text-caption-1-medium text-text-tertiary">{isHi ? 'परियोजनाएँ' : 'Projects'}</div>
                    </div>
                    <Link
                      href={activeSectorMeta ? `/projects?sector=${activeSectorMeta.sector}` : '/projects'}
                      className="inline-flex items-center gap-1 text-body-2-semibold text-portal-active hover:underline"
                    >
                      <span>{isHi ? 'देखें' : 'Explore'}</span>
                      <RiArrowRightUpLine className="size-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Panel 3: Top Blocks Vertical Bar Chart with Interactive Hover Highlighting */}
            <div
              className={cx(
                'flex flex-col overflow-hidden border border-border-button-default bg-background-primary-default shadow-xs transition-shadow hover:shadow-sm',
                !hasPartnerProjects && 'lg:col-span-2',
              )}
            >
              <div className="flex items-center justify-between gap-2 bg-portal-panel-header px-5 py-3 text-portal-panel-header-text">
                <h2 className="text-body-medium font-semibold">
                  {isHi ? `प्रखंड-वार ${basisLabel}` : `Ramgarh Blocks by ${basisLabel}`}
                </h2>
                {blockFilter !== '__all__' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setBlockFilter('__all__');
                      setPanchayatFilter('__all__');
                    }}
                    className="cursor-pointer border border-white/30 bg-white/15 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-white/25"
                  >
                    {blockFilter} ×
                  </button>
                ) : null}
              </div>
              <div className="h-[320px] w-full p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={blockBarData}
                    margin={{top: 16, right: 16, left: 4, bottom: 28}}
                    onMouseMove={(state) => {
                      const idx = state?.activeTooltipIndex;
                      setHoveredBlockBar(typeof idx === 'number' ? idx : hoveredBlockBar);
                    }}
                    onMouseLeave={() => setHoveredBlockBar(null)}
                  >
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
                      cursor={{fill: 'var(--color-portal-surface-tint)'}}
                      content={
                        <ChartTooltipCard
                          totalValue={totalBlockChartValue}
                          hint={isHi ? 'फ़िल्टर करने के लिए बार पर क्लिक करें' : 'Click bar to toggle block filter'}
                        />
                      }
                    />
                    <Bar
                      dataKey="value"
                      name={basisLabel}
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
                      {blockBarData.map((entry, idx) => {
                        const isSelected = blockFilter === entry.block;
                        const isHovered = hoveredBlockBar === idx;
                        const dim = hoveredBlockBar !== null && !isHovered;
                        return (
                          <Cell
                            key={entry.block}
                            fill={isSelected ? 'var(--color-portal-navy)' : CHART_PALETTE[idx % CHART_PALETTE.length]}
                            fillOpacity={dim ? 0.45 : 1}
                            stroke={isHovered || isSelected ? 'var(--color-portal-navy)' : 'transparent'}
                            strokeWidth={2}
                          />
                        );
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Panel 4: Top CSR Partners Horizontal Bar Chart with Interactive Hover Highlighting */}
            {hasPartnerProjects ? (
            <div className="flex flex-col overflow-hidden border border-border-button-default bg-background-primary-default shadow-xs transition-shadow hover:shadow-sm">
              <div className="flex items-center justify-between gap-2 bg-portal-panel-header px-5 py-3 text-portal-panel-header-text">
                <h2 className="text-body-medium font-semibold">
                  {isHi ? 'प्रमुख CSR साझेदार (रामगढ़)' : 'Top CSR Partners in Ramgarh'}
                </h2>
                {orgFilter !== '__all__' ? (
                  <button
                    type="button"
                    onClick={() => setOrgFilter('__all__')}
                    className="cursor-pointer border border-white/30 bg-white/15 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-white/25"
                  >
                    {isHi ? 'साझेदार फ़िल्टर हटाएँ ×' : 'Clear partner ×'}
                  </button>
                ) : null}
              </div>
              <div className="h-[320px] w-full p-4">
                {partnerBarData.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-body-2-regular text-text-secondary">
                    {isHi ? 'चयनित फ़िल्टर के लिए कोई साझेदार व्यय दर्ज नहीं है।' : 'No partner commitments match the selected filters.'}
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={partnerBarData}
                      layout="vertical"
                      margin={{top: 8, right: 64, left: 8, bottom: 8}}
                      onMouseMove={(state) => {
                        const idx = state?.activeTooltipIndex;
                        setHoveredPartnerBar(typeof idx === 'number' ? idx : hoveredPartnerBar);
                      }}
                      onMouseLeave={() => setHoveredPartnerBar(null)}
                    >
                      <CartesianGrid horizontal={false} stroke="var(--color-separator-border)" strokeDasharray="3 3" />
                      <XAxis type="number" tickFormatter={fmtInrTick} tick={{fontSize: 11, fill: 'var(--color-text-secondary)'}} />
                      <YAxis type="category" dataKey="label" width={150} tick={{fontSize: 11, fill: 'var(--color-text-primary)'}} interval={0} />
                      <Tooltip
                        cursor={{fill: 'var(--color-portal-surface-tint)'}}
                        content={
                          <ChartTooltipCard
                            totalValue={totalPartnerChartValue}
                            hint={isHi ? 'साझेदार फ़िल्टर करने हेतु क्लिक करें' : 'Click bar to filter by partner'}
                          />
                        }
                      />
                      <Bar
                        dataKey="value"
                        name={basisLabel}
                        radius={0}
                        cursor="pointer"
                        onClick={(d: unknown) => {
                          const id = (d as {payload?: {id?: string}})?.payload?.id;
                          if (id) setOrgFilter(orgFilter === id ? '__all__' : id);
                        }}
                      >
                        {partnerBarData.map((entry, idx) => {
                          const isSelected = orgFilter === entry.id;
                          const isHovered = hoveredPartnerBar === idx;
                          const dim = hoveredPartnerBar !== null && !isHovered;
                          return (
                            <Cell
                              key={entry.fullName}
                              fill={isSelected ? 'var(--color-portal-navy)' : CHART_PALETTE[idx % CHART_PALETTE.length]}
                              fillOpacity={dim ? 0.45 : 1}
                              stroke={isHovered || isSelected ? 'var(--color-portal-navy)' : 'transparent'}
                              strokeWidth={2}
                            />
                          );
                        })}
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
            ) : null}
          </div>

          {/* Interactive Live Project Spotlight (hover highlights block on map & sector hexagon!) */}
          <div className="overflow-hidden border border-border-button-default bg-background-primary-default shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-portal-panel-header px-5 py-3 text-portal-panel-header-text">
              <div className="flex items-center gap-2">
                <h2 className="text-body-medium font-semibold">
                  {isHi ? 'चयनित फ़िल्टर के अनुसार CSR परियोजनाएँ' : 'Matching CSR Projects Spotlight'}
                </h2>
                <span className="border border-white/25 bg-white/15 px-2 py-0.5 font-mono text-[11px] tabular-nums">
                  {activeRows.length}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Link href={projectsHref} className="inline-flex items-center gap-1 text-caption-1-semibold text-white hover:underline">
                  <span>{isHi ? 'सभी परियोजनाएँ देखें' : 'View full register'}</span>
                  <RiArrowRightLine className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {spotlightRows.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 p-8 text-center">
                <p className="text-body-2-medium text-text-secondary">
                  {isHi ? 'चयनित फ़िल्टर से कोई परियोजना मेल नहीं खाती।' : 'No projects match the current filter combination.'}
                </p>
                <Button variant="secondary" size="small" onClick={clearAllFilters}>
                  {isHi ? 'फ़िल्टर रीसेट करें' : 'Reset filters'}
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 divide-y divide-separator-border md:grid-cols-2 md:divide-x md:divide-y-0">
                {spotlightRows.map((proj) => {
                  const amount = amountOn(basis, proj);
                  const sectorLabel = t.tax.sectors[proj.sector].label;
                  const statusLabel = t.tax.status[proj.status] ?? proj.status;
                  return (
                    <Link
                      key={proj.id}
                      href={`/projects/${proj.slug}`}
                      onMouseEnter={() => setHoveredProjectId(proj.id)}
                      onMouseLeave={() => setHoveredProjectId(null)}
                      className="group relative flex flex-col justify-between gap-2.5 border-b border-separator-border p-4 transition-colors duration-150 hover:bg-portal-surface-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus-ring"
                    >
                      <span className="absolute inset-y-0 start-0 w-1 origin-top scale-y-0 bg-portal-active transition-transform duration-150 group-hover:scale-y-100" />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-caption-1-medium text-text-tertiary">
                          {proj.referenceNumber} · {proj.blockName}
                        </span>
                        <span className="inline-flex items-center gap-1.5 border border-border-button-default bg-background-secondary-default px-2 py-0.5 text-[11px] font-medium text-text-secondary group-hover:border-portal-active group-hover:text-portal-active">
                          <IllustrationSectorBadge
                            sector={proj.sector}
                            showLabel={false}
                            width={22}
                            height={16}
                            badgeClassName="h-4 w-6"
                          />
                          {sectorLabel}
                        </span>
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 flex-1 items-start gap-2.5">
                          {proj.coverImageUrl ? (
                            <div className="hidden h-11 w-16 shrink-0 overflow-hidden border border-separator-border bg-background-secondary-default sm:block">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={coverSrc(proj.coverImageUrl)} alt={proj.title} loading="lazy" className="size-full object-cover" />
                            </div>
                          ) : null}
                          <h3 className="line-clamp-2 text-body-medium font-semibold text-text-primary group-hover:text-portal-active">
                            {proj.title}
                          </h3>
                        </div>
                        <span className="flex max-w-32 shrink-0 flex-col items-end text-end">
                          <span className="font-mono text-body-2-semibold text-portal-kpi-accent tabular-nums">
                            {amount > 0 ? formatINRCompact(amount) : '—'}
                          </span>
                          <span className="text-caption-1-regular text-text-tertiary">{basisLabel}</span>
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-caption-1-regular text-text-secondary">
                        <span>
                          {statusLabel}
                          {proj.progressPct !== null ? ` · ${proj.progressPct}%` : ''}
                          {proj.targetBeneficiaries ? ` · ${formatNumber(proj.targetBeneficiaries)} ${isHi ? 'लाभार्थी' : 'beneficiaries'}` : ''}
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-portal-active opacity-80 transition-opacity duration-150 group-hover:opacity-100">
                          <span>{isHi ? 'विवरण' : 'Inspect'}</span>
                          <RiArrowRightUpLine className="size-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
            {activeRows.length > 0 ? (
              <div className="border-t border-separator-border px-4 pb-4">
                <ListPagination
                  page={spotlightPaged.page}
                  totalPages={spotlightPaged.totalPages}
                  total={spotlightPaged.total}
                  pageSize={spotlightPaged.pageSize}
                  onChange={spotlightPaged.setPage}
                  isHi={isHi}
                />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
