'use client';

import {useMemo, useState} from 'react';
import Link from 'next/link';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  RiArrowUpDownLine,
  RiBankLine,
  RiBuilding2Line,
  RiCheckboxCircleLine,
  RiDownloadLine,
  RiFilter3Line,
  RiFundsLine,
  RiGroupLine,
  RiHandCoinLine,
  RiHourglassLine,
  RiRestartLine,
} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {SearchField} from '@/components/base/search-field/search-field';
import {Select, SelectItem} from '@/components/base/select/select';
import {Tab, TabList, TabPanel, Tabs} from '@/components/base/tabs/tabs';
import {EmptyStateCard, ProjectStatusBadge, SurfaceCard, ToneChip} from '@/components/ui/common';
import {ProgressBar} from '@/components/ui/progress';
import {PagedTable} from '@/components/ui/list-pagination';
import {SimpleCell, SimpleRow} from '@/components/ui/simple-table';
import {SECTOR_META, formatDate, formatINRCompact, formatINRDifference, formatNumber, todayIST} from '@/lib/format';
import {DIRECT_RELEASE, TAX_DEDUCTION} from '@/lib/fund-labels';
import {anyText, oneOf, useUrlChoice} from '@/lib/use-url-choice';
import type {MasterRegisterBucket} from '@/server/sanction-stage';
import type {DcExecutiveData} from '@/server/services/dc-dashboard';
import {cx} from '@/utils/cx';

const ROWS_PER_PAGE = 10;

const CHART_COLORS = [
  'var(--color-chart-6)',
  'var(--color-chart-1)',
  'var(--color-portal-kpi-accent)',
  'var(--color-orange-500)',
  'var(--color-chart-5)',
  'var(--color-chart-3)',
  'var(--color-chart-4)',
  'var(--color-chart-9)',
];

/** A proposal has only an estimate, so none of it counts as sanctioned money. */
const sanctionedOf = (row: {stageGroup: string; sanctionedAmount: number}): number => (row.stageGroup === 'PENDING_SANCTION' ? 0 : row.sanctionedAmount);

const STAGES = ['ALL', 'IN_PROGRESS', 'SANCTIONED_NOT_STARTED', 'DELAYED', 'COMPLETED', 'PENDING_SANCTION'] as const;
type Stage = (typeof STAGES)[number];
const SHEETS = ['companies', 'projects', 'ledger'] as const;
type Sheet = (typeof SHEETS)[number];

const ENTRY_TYPE_LABEL: Record<string, string> = {
  COMPANY_RECEIPT: 'Company Deposit',
  INTEREST_CREDIT: 'Bank Interest',
  [TAX_DEDUCTION]: 'Bank Tax',
  LEGACY_RECEIPT: 'Prior-Year Balance',
  OTHER_RECEIPT: 'Other Receipt',
  PROJECT_RELEASE: 'Project Release',
  [DIRECT_RELEASE]: 'Project Release',
  REVERSAL: 'Reversal',
};

function csvEscape(v: string | number | null | undefined): string {
  const s = String(v ?? '');
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number | null | undefined>>) {
  const csv = [headers.map(csvEscape).join(','), ...rows.map((r) => r.map(csvEscape).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], {type: 'text/csv;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const fmtAxis = (v: number) =>
  v >= 1e7 ? `₹${(v / 1e7).toFixed(1)}Cr` : v >= 1e5 ? `₹${(v / 1e5).toFixed(0)}L` : v > 0 ? `₹${(v / 1000).toFixed(0)}k` : '₹0';

export function ExecutiveCsrWorkbench({data}: {data: DcExecutiveData}) {
  const [search, setSearch] = useState('');
  const [fy, setFy] = useUrlChoice('fy', 'ALL', anyText);
  const [block, setBlock] = useUrlChoice('block', 'ALL', anyText);
  const [companyId, setCompanyId] = useUrlChoice('company', 'ALL', anyText);
  const [sector, setSector] = useUrlChoice('sector', 'ALL', anyText);
  const [bucket, setBucket] = useUrlChoice<Stage>('stage', 'ALL', oneOf(STAGES));
  const [blockMetric, setBlockMetric] = useState<'sanctioned' | 'count' | 'verified'>('sanctioned');
  const [sheetTab, setSheetTab] = useUrlChoice<Sheet>('sheet', 'companies', oneOf(SHEETS));
  const [compSort, setCompSort] = useState<'committed' | 'remaining' | 'released'>('committed');
  const [projSort, setProjSort] = useState<'sanctioned' | 'released' | 'progress'>('sanctioned');

  const fyOptions = useMemo(() => {
    const set = new Set<string>();
    for (const r of data.masterRegister) if (r.financialYear) set.add(r.financialYear);
    for (const p of data.preSanctionPipeline) if (p.financialYear) set.add(p.financialYear);
    return Array.from(set).sort().reverse();
  }, [data.masterRegister, data.preSanctionPipeline]);

  const combinedRows = useMemo(() => {
    const sanctioned = data.masterRegister.map((r) => ({
      ...r,
      stageGroup: r.bucket as MasterRegisterBucket | 'PENDING_SANCTION',
    }));
    const pending = data.preSanctionPipeline.map((p) => ({
      id: p.id,
      referenceNumber: p.referenceNumber,
      title: p.title,
      sector: p.sector,
      status: p.status,
      bucket: 'SANCTIONED_NOT_STARTED' as MasterRegisterBucket,
      stageGroup: 'PENDING_SANCTION' as const,
      blockName: p.blockName,
      departmentName: p.departmentName,
      financialYear: p.financialYear,
      isHistorical: false,
      targetBeneficiaries: p.targetBeneficiaries,
      corporateIds: [] as string[],
      corporateNames: [] as string[],
      approvalReference: null as string | null,
      sanctionLetterDate: null as string | null,
      sanctionedAmount: p.estimatedBudget,
      csrCommitment: 0,
      fundsReleased: 0,
      expenditureReported: 0,
      expenditureVerified: 0,
      physicalPercent: 0,
    }));
    return [...sanctioned, ...pending];
  }, [data.masterRegister, data.preSanctionPipeline]);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = combinedRows.filter((r) => {
      if (fy !== 'ALL' && (r.financialYear ?? '') !== fy) return false;
      if (block !== 'ALL' && r.blockName !== block) return false;
      if (companyId !== 'ALL' && !r.corporateIds.includes(companyId)) return false;
      if (sector !== 'ALL' && r.sector !== sector) return false;
      if (bucket !== 'ALL' && r.stageGroup !== bucket) return false;
      if (q) {
        const hay = `${r.title} ${r.referenceNumber} ${r.blockName} ${r.departmentName} ${r.approvalReference ?? ''} ${r.corporateNames.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (projSort === 'released') return b.fundsReleased - a.fundsReleased;
      if (projSort === 'progress') return b.physicalPercent - a.physicalPercent;
      return b.sanctionedAmount - a.sanctionedAmount;
    });
  }, [combinedRows, fy, block, companyId, sector, bucket, search, projSort]);

  const filteredCompanies = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = data.industryOverview.filter((c) => {
      if (companyId !== 'ALL' && c.id !== companyId) return false;
      if (q && !`${c.displayName} ${c.legalName} ${c.cin ?? ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      if (compSort === 'remaining') return b.remainingFunds - a.remainingFunds;
      if (compSort === 'released') return b.released - a.released;
      return b.districtCommitments - a.districtCommitments;
    });
  }, [data.industryOverview, companyId, search, compSort]);

  const totals = useMemo(() => {
    const sanctioned = filteredProjects.reduce((s, r) => s + sanctionedOf(r), 0);
    const committed = filteredProjects.reduce((s, r) => s + r.csrCommitment, 0);
    const released = filteredProjects.reduce((s, r) => s + r.fundsReleased, 0);
    const verified = filteredProjects.reduce((s, r) => s + r.expenditureVerified, 0);
    const beneficiaries = filteredProjects.reduce((s, r) => s + r.targetBeneficiaries, 0);
    const pos = data.fundDashboard.position;
    const bankRemaining = pos ? pos.availableForAllocation : Math.max(0, committed - verified);
    const deposited = companyId === 'ALL' ? pos?.cumulativeReceived : filteredCompanies.reduce((s, c) => s + c.directDeposits, 0);
    const totalFund = pos ? (deposited ?? 0) : committed || filteredCompanies.reduce((s, c) => s + c.districtCommitments, 0);
    const interestAdded = pos ? pos.interestCredits : 0;
    const taxDeducted = pos ? pos.taxDeducted : 0;
    const utilizationPct = sanctioned > 0 ? Math.min(100, Math.round((verified / sanctioned) * 100)) : 0;
    return {sanctioned, approvedCount: filteredProjects.filter((r) => r.stageGroup !== 'PENDING_SANCTION').length, committed, released, verified, beneficiaries, bankRemaining, totalFund, interestAdded, taxDeducted, utilizationPct};
  }, [filteredProjects, filteredCompanies, companyId, data.fundDashboard.position]);

  // Chart datasets
  const companyChartData = useMemo(() => {
    return filteredCompanies
      .filter((c) => c.districtCommitments > 0 || c.released > 0 || c.verified > 0 || (c.statutoryCsrObligation ?? 0) > 0)
      .slice(0, 8)
      .map((c) => ({
        id: c.id,
        name: c.displayName.length > 22 ? `${c.displayName.slice(0, 20)}…` : c.displayName,
        fullName: c.displayName,
        Committed: c.districtCommitments,
        Released: c.released,
        Verified: c.verified,
        Remaining: c.remainingFunds,
      }));
  }, [filteredCompanies]);

  const fundWaterfallData = useMemo(() => {
    const pos = data.fundDashboard.position;
    return [
      {stage: 'Deposits', amount: pos ? pos.companyReceipts : totals.totalFund},
      {stage: 'Interest', amount: totals.interestAdded},
      ...(totals.taxDeducted > 0 ? [{stage: 'Bank tax', amount: totals.taxDeducted}] : []),
      {stage: 'Sanctioned', amount: totals.sanctioned},
      {stage: 'Committed', amount: totals.committed},
      {stage: 'Released', amount: totals.released},
      {stage: 'Verified', amount: totals.verified},
      {stage: 'Remaining', amount: totals.bankRemaining},
    ];
  }, [data.fundDashboard.position, totals]);

  const blockChartData = useMemo(() => {
    const map = new Map<string, {block: string; sanctioned: number; verified: number; count: number}>();
    for (const b of data.masterOptions.blocks) map.set(b.name, {block: b.name, sanctioned: 0, verified: 0, count: 0});
    for (const r of filteredProjects) {
      const cur = map.get(r.blockName) ?? {block: r.blockName, sanctioned: 0, verified: 0, count: 0};
      cur.sanctioned += sanctionedOf(r);
      cur.verified += r.expenditureVerified;
      cur.count += 1;
      map.set(r.blockName, cur);
    }
    return Array.from(map.values()).sort((a, b) => b[blockMetric] - a[blockMetric]);
  }, [data.masterOptions.blocks, filteredProjects, blockMetric]);

  const sectorPieData = useMemo(() => {
    const map = new Map<string, {sectorKey: string; name: string; value: number; count: number}>();
    for (const r of filteredProjects) {
      const label = SECTOR_META[r.sector]?.label ?? r.sector;
      const cur = map.get(r.sector) ?? {sectorKey: r.sector, name: label, value: 0, count: 0};
      cur.value += sanctionedOf(r);
      cur.count += 1;
      map.set(r.sector, cur);
    }
    return Array.from(map.values())
      .filter((s) => s.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [filteredProjects]);

  const stagePieData = useMemo(() => {
    const groups: Array<{key: MasterRegisterBucket | 'PENDING_SANCTION'; name: string}> = [
      {key: 'IN_PROGRESS', name: 'In Progress'},
      {key: 'COMPLETED', name: 'Completed'},
      {key: 'SANCTIONED_NOT_STARTED', name: 'Sanctioned'},
      {key: 'DELAYED', name: 'Delayed'},
      {key: 'PENDING_SANCTION', name: 'Pending Review'},
    ];
    return groups
      .map((g) => ({...g, value: filteredProjects.filter((r) => r.stageGroup === g.key).length}))
      .filter((g) => g.value > 0);
  }, [filteredProjects]);

  const hasFilters = search !== '' || fy !== 'ALL' || block !== 'ALL' || companyId !== 'ALL' || sector !== 'ALL' || bucket !== 'ALL';
  const resetFilters = () => {
    setSearch('');
    setFy('ALL');
    setBlock('ALL');
    setCompanyId('ALL');
    setSector('ALL');
    setBucket('ALL');
  };

  const ledgerEntries = data.fundDashboard.entries;

  return (
    <div className="flex flex-col gap-5">
      {/* The fund first, then what was sanctioned, released and is still to be released */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="group flex sm:col-span-2 min-w-0 flex-col justify-between gap-1.5 border border-border-button-default bg-background-primary-default p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-portal-active hover:shadow-md">
          <div className="flex items-start justify-between gap-2">
            <span className="text-caption-1-semibold uppercase tracking-wide text-text-tertiary">Total CSR Fund Till Date</span>
            <RiBuilding2Line className="size-4 shrink-0 text-portal-active transition-transform group-hover:scale-110" aria-hidden="true" />
          </div>
          <span className="break-words font-mono text-title-3-semibold text-text-primary tabular-nums sm:text-title-2-semibold xl:text-title-1-semibold">
            {formatINRCompact(totals.totalFund)}
          </span>
          <span className="truncate text-caption-1-regular text-text-secondary">
            {!data.fundDashboard.position ? `${filteredCompanies.length} CSR companies` : companyId === 'ALL' ? (totals.taxDeducted > 0 ? 'Opening balance + all deposits − bank tax' : 'Opening balance + all deposits') : 'Deposits of this company'}
          </span>
        </div>

        <div className="group flex min-w-0 flex-col justify-between gap-1.5 border border-portal-active bg-background-primary-default p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-start justify-between gap-2">
            <span className="text-caption-1-semibold uppercase tracking-wide text-text-tertiary">Remaining Fund</span>
            <RiBankLine className="size-4 shrink-0 text-portal-kpi-accent transition-transform group-hover:scale-110" aria-hidden="true" />
          </div>
          <span className="break-words font-mono text-title-3-semibold text-portal-kpi-accent tabular-nums sm:text-title-2-semibold xl:text-title-1-semibold">
            {formatINRCompact(totals.bankRemaining)}
          </span>
          <span className="truncate text-caption-1-regular text-text-secondary">
            {data.fundDashboard.position ? `Interest: ${formatINRCompact(totals.interestAdded)}${totals.taxDeducted > 0 ? ` · Tax: ${formatINRCompact(totals.taxDeducted)}` : ''}` : 'Unspent commitment'}
          </span>
        </div>

        <div className="group flex min-w-0 flex-col justify-between gap-1.5 border border-border-button-default bg-background-primary-default p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-portal-active hover:shadow-md">
          <div className="flex items-start justify-between gap-2">
            <span className="text-caption-1-semibold uppercase tracking-wide text-text-tertiary">Sanctioned</span>
            <RiFundsLine className="size-4 shrink-0 text-portal-active transition-transform group-hover:scale-110" aria-hidden="true" />
          </div>
          <span className="break-words font-mono text-title-3-semibold text-text-primary tabular-nums sm:text-title-2-semibold xl:text-title-1-semibold">
            {formatINRCompact(totals.sanctioned)}
          </span>
          <span className="truncate text-caption-1-regular text-text-secondary">{totals.approvedCount} projects</span>
        </div>

        <div className="group flex min-w-0 flex-col justify-between gap-1.5 border border-border-button-default bg-background-primary-default p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-portal-active hover:shadow-md">
          <div className="flex items-start justify-between gap-2">
            <span className="text-caption-1-semibold uppercase tracking-wide text-text-tertiary">Released</span>
            <RiHandCoinLine className="size-4 shrink-0 text-portal-active transition-transform group-hover:scale-110" aria-hidden="true" />
          </div>
          <span className="break-words font-mono text-title-3-semibold text-text-primary tabular-nums sm:text-title-2-semibold xl:text-title-1-semibold">
            {formatINRCompact(totals.released)}
          </span>
          <span className="truncate text-caption-1-regular text-text-secondary">To agencies / works</span>
        </div>

        <div className="group flex min-w-0 flex-col justify-between gap-1.5 border border-border-button-default bg-background-primary-default p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-portal-active hover:shadow-md">
          <div className="flex items-start justify-between gap-2">
            <span className="text-caption-1-semibold uppercase tracking-wide text-text-tertiary">Yet to release</span>
            <RiHourglassLine className="size-4 shrink-0 text-portal-kpi-accent transition-transform group-hover:scale-110" aria-hidden="true" />
          </div>
          <span className="break-words font-mono text-title-3-semibold text-portal-kpi-accent tabular-nums sm:text-title-2-semibold xl:text-title-1-semibold">
            {formatINRDifference(totals.sanctioned, totals.released)}
          </span>
          <span className="truncate text-caption-1-regular text-text-secondary">Sanctioned − Released</span>
        </div>

        <div className="group flex min-w-0 flex-col justify-between gap-1.5 border border-border-button-default bg-background-primary-default p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-portal-active hover:shadow-md">
          <div className="flex items-start justify-between gap-2">
            <span className="text-caption-1-semibold uppercase tracking-wide text-text-tertiary">Verified Spent</span>
            <RiCheckboxCircleLine className="size-4 shrink-0 text-portal-kpi-accent transition-transform group-hover:scale-110" aria-hidden="true" />
          </div>
          <span className="break-words font-mono text-title-3-semibold text-text-primary tabular-nums sm:text-title-2-semibold xl:text-title-1-semibold">
            {formatINRCompact(totals.verified)}
          </span>
          <span className="truncate text-caption-1-regular text-text-secondary">{totals.utilizationPct}% of sanctioned</span>
        </div>

        <div className="group flex min-w-0 flex-col justify-between gap-1.5 border border-border-button-default bg-background-primary-default p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-portal-active hover:shadow-md">
          <div className="flex items-start justify-between gap-2">
            <span className="text-caption-1-semibold uppercase tracking-wide text-text-tertiary">Beneficiaries</span>
            <RiGroupLine className="size-4 shrink-0 text-portal-active transition-transform group-hover:scale-110" aria-hidden="true" />
          </div>
          <span className="break-words font-mono text-title-3-semibold text-text-primary tabular-nums sm:text-title-2-semibold xl:text-title-1-semibold">
            {formatNumber(totals.beneficiaries)}
          </span>
          <span className="truncate text-caption-1-regular text-text-secondary">
            {block === 'ALL' ? 'Across 6 blocks' : `${block} block`}
          </span>
        </div>
      </div>

      {/* Filters */}
      <SurfaceCard
        title={
          <span className="inline-flex items-center gap-2">
            <RiFilter3Line className="size-4 text-portal-active" aria-hidden="true" />
            <span>Filters</span>
          </span>
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            {hasFilters ? (
              <Button size="xs" variant="secondary" leadingIcon={RiRestartLine} onClick={resetFilters}>
                Reset ({filteredProjects.length})
              </Button>
            ) : null}
            <Button
              size="xs"
              variant="primary"
              leadingIcon={RiDownloadLine}
              onClick={() =>
                downloadCsv(
                  `ramgarh-csr-projects-${todayIST()}.csv`,
                  ['Ref #', 'Title', 'Company', 'Block', 'Sector', 'FY', 'Status', 'Sanctioned INR', 'Committed INR', 'Released INR', 'Yet to release INR', 'Verified INR', 'Progress %'],
                  filteredProjects.map((r) => [
                    r.referenceNumber,
                    r.title,
                    r.corporateNames.join('; ') || 'District Pool',
                    r.blockName,
                    SECTOR_META[r.sector]?.label ?? r.sector,
                    r.financialYear ?? '',
                    r.status,
                    r.sanctionedAmount,
                    r.csrCommitment,
                    r.fundsReleased,
                    r.stageGroup === 'PENDING_SANCTION' ? '' : r.sanctionedAmount - r.fundsReleased,
                    r.expenditureVerified,
                    r.physicalPercent,
                  ]),
                )
              }
            >
              Export Filtered CSV
            </Button>
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="min-w-0">
            <SearchField
              label="Search"
              aria-label="Search projects or companies"
              placeholder="Title, Ref #, Order #..."
              value={search}
              onChange={setSearch}
              onClear={() => setSearch('')}
              shape="rounded"
            />
          </div>

          <div className="min-w-0">
            <Select label="Financial Year" selectedKey={fy} onSelectionChange={(k) => k !== null && setFy(String(k))}>
              <SelectItem id="ALL">All FYs</SelectItem>
              {fyOptions.map((y) => (
                <SelectItem key={y} id={y}>
                  FY {y}
                </SelectItem>
              ))}
            </Select>
          </div>

          <div className="min-w-0">
            <Select label="Block" selectedKey={block} onSelectionChange={(k) => k !== null && setBlock(String(k))}>
              <SelectItem id="ALL">All 6 Blocks</SelectItem>
              {data.masterOptions.blocks.map((b) => (
                <SelectItem key={b.id} id={b.name}>
                  {b.name}
                </SelectItem>
              ))}
            </Select>
          </div>

          <div className="min-w-0">
            <Select label="CSR Company" selectedKey={companyId} onSelectionChange={(k) => k !== null && setCompanyId(String(k))}>
              <SelectItem id="ALL">All Companies ({data.industryOverview.length})</SelectItem>
              {data.industryOverview.map((c) => (
                <SelectItem key={c.id} id={c.id}>
                  {c.displayName}
                </SelectItem>
              ))}
            </Select>
          </div>

          <div className="min-w-0">
            <Select label="Sector" selectedKey={sector} onSelectionChange={(k) => k !== null && setSector(String(k))}>
              <SelectItem id="ALL">All Sectors</SelectItem>
              {Object.entries(SECTOR_META).map(([k, v]) => (
                <SelectItem key={k} id={k}>
                  {v.label}
                </SelectItem>
              ))}
            </Select>
          </div>

          <div className="min-w-0">
            <Select
              label="Stage"
              selectedKey={bucket}
              onSelectionChange={(k) => k !== null && setBucket(String(k) as typeof bucket)}
            >
              <SelectItem id="ALL">All Stages</SelectItem>
              <SelectItem id="IN_PROGRESS">In Progress</SelectItem>
              <SelectItem id="SANCTIONED_NOT_STARTED">Sanctioned</SelectItem>
              <SelectItem id="DELAYED">Delayed</SelectItem>
              <SelectItem id="COMPLETED">Completed</SelectItem>
              <SelectItem id="PENDING_SANCTION">Awaiting Sanction / Review</SelectItem>
            </Select>
          </div>
        </div>
      </SurfaceCard>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <SurfaceCard title="CSR Company Funds Breakdown" subtitle="Click a bar to filter dashboard by company.">
          {companyChartData.length === 0 ? (
            <EmptyStateCard title="No corporate fund allocations match filters" />
          ) : (
            <ResponsiveContainer width="100%" height={290}>
              <BarChart data={companyChartData} layout="vertical" margin={{top: 6, right: 18, bottom: 6, left: 6}}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-separator-border)" horizontal={false} />
                <XAxis type="number" tickFormatter={fmtAxis} tick={{fontSize: 11, fill: 'var(--color-text-secondary)'}} stroke="var(--color-separator-border)" />
                <YAxis type="category" dataKey="name" width={110} tick={{fontSize: 11, fill: 'var(--color-text-primary)'}} stroke="var(--color-separator-border)" />
                <Tooltip
                  cursor={{fill: 'var(--color-background-secondary-default)'}}
                  contentStyle={{background: 'var(--color-background-primary-default)', border: '1px solid var(--color-border-button-default)', fontSize: 12}}
                  formatter={(v: unknown) => formatINRCompact(Number(v))}
                />
                <Legend wrapperStyle={{fontSize: 12}} />
                <Bar
                  dataKey="Committed"
                  fill="var(--color-chart-6)"
                  cursor="pointer"
                  onClick={(d: unknown) => {
                    const id = (d as {payload?: {id?: string}})?.payload?.id;
                    if (id) setCompanyId(companyId === id ? 'ALL' : id);
                  }}
                />
                <Bar dataKey="Released" fill="var(--color-chart-1)" />
                <Bar dataKey="Verified" fill="var(--color-portal-kpi-accent)" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </SurfaceCard>

        <SurfaceCard title="CSR Fund Pipeline & Remaining Balance" subtitle="Bank receipts, interest, sanctions, releases, and remaining.">
          <ResponsiveContainer width="100%" height={290}>
            <BarChart data={fundWaterfallData} margin={{top: 10, right: 12, bottom: 8, left: 4}}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-separator-border)" vertical={false} />
              <XAxis dataKey="stage" interval={0} angle={-30} textAnchor="end" height={52} tick={{fontSize: 11, fill: 'var(--color-text-primary)'}} stroke="var(--color-separator-border)" />
              <YAxis tickFormatter={fmtAxis} width={60} tick={{fontSize: 11, fill: 'var(--color-text-secondary)'}} stroke="var(--color-separator-border)" />
              <Tooltip
                cursor={{fill: 'var(--color-background-secondary-default)'}}
                contentStyle={{background: 'var(--color-background-primary-default)', border: '1px solid var(--color-border-button-default)', fontSize: 12}}
                formatter={(v: unknown) => [formatINRCompact(Number(v)), 'Amount']}
              />
              <Bar dataKey="amount">
                {fundWaterfallData.map((entry, idx) => (
                  <Cell
                    key={entry.stage}
                    fill={entry.stage === 'Remaining' ? 'var(--color-portal-kpi-accent)' : CHART_COLORS[idx % CHART_COLORS.length]}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </SurfaceCard>

        <SurfaceCard
          title="Block-Wise Allocation (Click Bar to Filter)"
          action={
            <div className="inline-flex border border-border-button-default bg-background-secondary-default p-0.5">
              {(
                [
                  {id: 'sanctioned', label: 'Budget'},
                  {id: 'verified', label: 'Spent'},
                  {id: 'count', label: 'Works'},
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setBlockMetric(m.id)}
                  className={cx(
                    'cursor-pointer px-2.5 py-1 text-caption-1-semibold',
                    blockMetric === m.id ? 'bg-portal-active text-portal-navy-foreground' : 'text-text-secondary hover:text-text-primary',
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
          }
        >
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={blockChartData} margin={{top: 8, right: 12, bottom: 6, left: 4}}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-separator-border)" vertical={false} />
              <XAxis dataKey="block" tick={{fontSize: 11, fill: 'var(--color-text-primary)'}} stroke="var(--color-separator-border)" />
              <YAxis
                tickFormatter={(v: number) => (blockMetric === 'count' ? String(v) : fmtAxis(v))}
                width={58}
                tick={{fontSize: 11, fill: 'var(--color-text-secondary)'}}
                stroke="var(--color-separator-border)"
                allowDecimals={false}
              />
              <Tooltip
                cursor={{fill: 'var(--color-background-secondary-default)'}}
                contentStyle={{background: 'var(--color-background-primary-default)', border: '1px solid var(--color-border-button-default)', fontSize: 12}}
                formatter={(v: unknown) => [blockMetric === 'count' ? `${v} works` : formatINRCompact(Number(v)), blockMetric.toUpperCase()]}
              />
              <Bar
                dataKey={blockMetric}
                cursor="pointer"
                onClick={(d: unknown) => {
                  const b = (d as {payload?: {block?: string}})?.payload?.block;
                  if (b) setBlock(block === b ? 'ALL' : b);
                }}
              >
                {blockChartData.map((entry, idx) => (
                  <Cell
                    key={entry.block}
                    fill={block === entry.block ? 'var(--color-portal-active)' : CHART_COLORS[idx % CHART_COLORS.length]}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </SurfaceCard>

        <SurfaceCard title="Sector Allocation & Project Status">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1 text-center text-caption-1-semibold text-text-secondary">By Sector (Outlay ₹)</p>
              {sectorPieData.length === 0 ? (
                <EmptyStateCard title="No data" />
              ) : (
                <ResponsiveContainer width="100%" height={235}>
                  <PieChart>
                    <Pie
                      data={sectorPieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius="48%"
                      outerRadius="78%"
                      paddingAngle={1}
                      cursor="pointer"
                      onClick={(d: unknown) => {
                        const k = (d as {payload?: {sectorKey?: string}})?.payload?.sectorKey;
                        if (k) setSector(sector === k ? 'ALL' : k);
                      }}
                    >
                      {sectorPieData.map((entry, i) => (
                        <Cell key={entry.sectorKey} fill={CHART_COLORS[i % CHART_COLORS.length]} stroke="var(--color-background-primary-default)" />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{background: 'var(--color-background-primary-default)', border: '1px solid var(--color-border-button-default)', fontSize: 12}}
                      formatter={(v: unknown) => formatINRCompact(Number(v))}
                    />
                    <Legend wrapperStyle={{fontSize: 11}} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            <div>
              <p className="mb-1 text-center text-caption-1-semibold text-text-secondary">By Stage (Works)</p>
              {stagePieData.length === 0 ? (
                <EmptyStateCard title="No data" />
              ) : (
                <ResponsiveContainer width="100%" height={235}>
                  <PieChart>
                    <Pie
                      data={stagePieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius="48%"
                      outerRadius="78%"
                      paddingAngle={1}
                      cursor="pointer"
                      onClick={(d: unknown) => {
                        const k = (d as {payload?: {key?: MasterRegisterBucket | 'PENDING_SANCTION'}})?.payload?.key;
                        if (k) setBucket(bucket === k ? 'ALL' : k);
                      }}
                    >
                      {stagePieData.map((entry, i) => (
                        <Cell key={entry.key} fill={CHART_COLORS[(i + 2) % CHART_COLORS.length]} stroke="var(--color-background-primary-default)" />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{background: 'var(--color-background-primary-default)', border: '1px solid var(--color-border-button-default)', fontSize: 12}}
                    />
                    <Legend wrapperStyle={{fontSize: 11}} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </SurfaceCard>
      </div>

      {/* Excel-Style Tabbed Pivot Tables */}
      <SurfaceCard padding="md">
        <Tabs selectedKey={sheetTab} onSelectionChange={(k) => setSheetTab(String(k) as typeof sheetTab)}>
          <TabList aria-label="CSR data sheets" className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <Tab id="companies" count={filteredCompanies.length}>
              CSR Company Funds
            </Tab>
            <Tab id="projects" count={filteredProjects.length}>
              Projects &amp; Schemes Sheet
            </Tab>
            <Tab id="ledger" count={ledgerEntries.length}>
              Bank Passbook
            </Tab>
          </TabList>

          <TabPanel id="companies">
            <div className="mt-3 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-caption-1-semibold text-text-tertiary">Sort:</span>
                  {(
                    [
                      {id: 'committed', label: 'Highest Given'},
                      {id: 'released', label: 'Released'},
                      {id: 'remaining', label: 'Unspent Remaining'},
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setCompSort(s.id)}
                      className={cx(
                        'inline-flex cursor-pointer items-center gap-1 border px-2.5 py-1 text-caption-1-semibold',
                        compSort === s.id
                          ? 'border-portal-active bg-portal-active text-portal-navy-foreground'
                          : 'border-border-button-default bg-background-secondary-default text-text-secondary hover:text-text-primary',
                      )}
                    >
                      <RiArrowUpDownLine className="size-3" aria-hidden="true" />
                      <span>{s.label}</span>
                    </button>
                  ))}
                </div>
                <Button
                  size="xs"
                  variant="secondary"
                  leadingIcon={RiDownloadLine}
                  onClick={() =>
                    downloadCsv(
                      'ramgarh-csr-company-funds.csv',
                      ['Company', 'Direct Bank Deposit', 'MoU Committed', 'Released', 'Verified Spent', 'Unspent Remaining', '2% Obligation', 'Projects'],
                      filteredCompanies.map((c) => [
                        c.displayName,
                        c.directDeposits,
                        c.commitment,
                        c.released,
                        c.verified,
                        c.remainingFunds,
                        c.statutoryCsrObligation ?? '',
                        c.projectCount,
                      ]),
                    )
                  }
                >
                  Export Company CSV
                </Button>
              </div>

              {filteredCompanies.length === 0 ? (
                <EmptyStateCard title="No CSR companies match filter" />
              ) : (
                <PagedTable
                  pageSize={ROWS_PER_PAGE}
                  ariaLabel="Company CSR funds ledger"
                  headers={['CSR Company', 'Bank Deposit', 'Committed', 'Released', 'Verified Spent', 'Remaining', '2% Obligation', 'Works']}
                >
                  {filteredCompanies.map((c) => (
                    <SimpleRow key={c.id}>
                      <SimpleCell>
                        <button
                          type="button"
                          onClick={() => setCompanyId(companyId === c.id ? 'ALL' : c.id)}
                          className="cursor-pointer text-start font-medium text-text-primary hover:text-portal-active hover:underline"
                        >
                          {c.displayName}
                        </button>
                        {c.cin ? <div className="font-mono text-caption-1-regular text-text-tertiary">{c.cin}</div> : null}
                      </SimpleCell>
                      <SimpleCell align="end" className="font-mono tabular-nums">
                        {formatINRCompact(c.directDeposits)}
                      </SimpleCell>
                      <SimpleCell align="end" className="font-mono tabular-nums">
                        {formatINRCompact(c.commitment)}
                      </SimpleCell>
                      <SimpleCell align="end" className="font-mono tabular-nums">
                        {formatINRCompact(c.released)}
                      </SimpleCell>
                      <SimpleCell align="end" className="font-mono tabular-nums">
                        {formatINRCompact(c.verified)}
                      </SimpleCell>
                      <SimpleCell align="end" className="font-mono font-semibold text-portal-kpi-accent tabular-nums">
                        {formatINRCompact(c.remainingFunds)}
                      </SimpleCell>
                      <SimpleCell align="end" className="font-mono text-text-secondary tabular-nums">
                        {c.statutoryCsrObligation !== null ? formatINRCompact(c.statutoryCsrObligation) : '—'}
                      </SimpleCell>
                      <SimpleCell align="end" className="font-mono tabular-nums">
                        {c.projectCount}
                      </SimpleCell>
                    </SimpleRow>
                  ))}
                </PagedTable>
              )}
            </div>
          </TabPanel>

          <TabPanel id="projects">
            <div className="mt-3 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-caption-1-semibold text-text-tertiary">Sort:</span>
                  {(
                    [
                      {id: 'sanctioned', label: 'Sanctioned ₹'},
                      {id: 'released', label: 'Released ₹'},
                      {id: 'progress', label: 'Progress %'},
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setProjSort(s.id)}
                      className={cx(
                        'inline-flex cursor-pointer items-center gap-1 border px-2.5 py-1 text-caption-1-semibold',
                        projSort === s.id
                          ? 'border-portal-active bg-portal-active text-portal-navy-foreground'
                          : 'border-border-button-default bg-background-secondary-default text-text-secondary hover:text-text-primary',
                      )}
                    >
                      <RiArrowUpDownLine className="size-3" aria-hidden="true" />
                      <span>{s.label}</span>
                    </button>
                  ))}
                </div>
                <span className="text-caption-1-regular text-text-tertiary">
                  {filteredProjects.length} scheme(s)
                </span>
              </div>

              {filteredProjects.length === 0 ? (
                <EmptyStateCard title="No projects match filters" />
              ) : (
                <PagedTable
                  pageSize={ROWS_PER_PAGE}
                  ariaLabel="Filtered CSR projects"
                  headers={['Project & Ref #', 'CSR Company', 'Block / FY', 'Status', 'Sanctioned', 'Released', 'Yet to release', 'Verified', 'Progress']}
                >
                  {filteredProjects.map((r) => (
                    <SimpleRow key={r.id}>
                      <SimpleCell>
                        <Link href={`/admin/projects/${r.id}`} className="font-medium text-text-primary hover:text-portal-active hover:underline">
                          {r.title}
                        </Link>
                        <div className="text-caption-1-regular text-text-tertiary">
                          {r.referenceNumber} · {SECTOR_META[r.sector]?.label ?? r.sector}
                        </div>
                      </SimpleCell>
                      <SimpleCell>
                        <span className="text-body-2-regular text-text-secondary">
                          {r.corporateNames.length > 0 ? r.corporateNames.join(', ') : '—'}
                        </span>
                      </SimpleCell>
                      <SimpleCell>
                        <div className="text-body-2-regular text-text-primary">{r.blockName}</div>
                        <div className="text-caption-1-regular text-text-tertiary">{r.financialYear ?? '—'}</div>
                      </SimpleCell>
                      <SimpleCell>
                        <ProjectStatusBadge status={r.status} />
                      </SimpleCell>
                      <SimpleCell align="end" className="font-mono tabular-nums">
                        {formatINRCompact(r.sanctionedAmount)}
                      </SimpleCell>
                      <SimpleCell align="end" className="font-mono tabular-nums">
                        {formatINRCompact(r.fundsReleased)}
                      </SimpleCell>
                      <SimpleCell align="end" className="font-mono text-portal-kpi-accent tabular-nums">
                        {r.stageGroup === 'PENDING_SANCTION' ? '—' : formatINRDifference(r.sanctionedAmount, r.fundsReleased)}
                      </SimpleCell>
                      <SimpleCell align="end" className="font-mono tabular-nums">
                        {formatINRCompact(r.expenditureVerified)}
                      </SimpleCell>
                      <SimpleCell>
                        <div className="flex min-w-[100px] items-center gap-2">
                          <ProgressBar label={`${r.title} progress`} isLabelHidden value={r.physicalPercent} tone={r.bucket === 'DELAYED' ? 'warning' : 'success'} />
                          <span className="font-mono text-caption-1-semibold tabular-nums">{r.physicalPercent}%</span>
                        </div>
                      </SimpleCell>
                    </SimpleRow>
                  ))}
                </PagedTable>
              )}
            </div>
          </TabPanel>

          <TabPanel id="ledger">
            <div className="mt-3 flex flex-col gap-3">
              <div className="flex justify-end">
                <Link href="/dc/funds" className="text-body-2-medium text-portal-active hover:underline">
                  Full passbook →
                </Link>
              </div>
              {ledgerEntries.length === 0 ? (
                <EmptyStateCard title="No bank entries yet" />
              ) : (
                <PagedTable pageSize={ROWS_PER_PAGE} ariaLabel="Bank ledger passbook" headers={['Date', 'Source / Company', 'Type', 'Order / UTR', 'Credit (+)', 'Debit (-)', 'Project']}>
                  {ledgerEntries.map((e) => (
                    <SimpleRow key={e.id}>
                      <SimpleCell className="whitespace-nowrap">{formatDate(e.transactionDate)}</SimpleCell>
                      <SimpleCell>{e.organizationName ?? e.sourceName ?? 'District Pool'}</SimpleCell>
                      <SimpleCell>
                        <ToneChip tone={e.direction === 'CREDIT' ? 'success' : 'warning'} label={ENTRY_TYPE_LABEL[e.entryType] ?? e.entryType} />
                      </SimpleCell>
                      <SimpleCell className="font-mono text-caption-1-regular">{e.bankReference ?? '—'}</SimpleCell>
                      <SimpleCell align="end" className="font-mono text-portal-kpi-accent tabular-nums">
                        {e.direction === 'CREDIT' ? formatINRCompact(Number(e.amount)) : '—'}
                      </SimpleCell>
                      <SimpleCell align="end" className="font-mono tabular-nums">
                        {e.direction === 'DEBIT' ? formatINRCompact(Number(e.amount)) : '—'}
                      </SimpleCell>
                      <SimpleCell>{e.projectReference ?? '—'}</SimpleCell>
                    </SimpleRow>
                  ))}
                </PagedTable>
              )}
            </div>
          </TabPanel>
        </Tabs>
      </SurfaceCard>
    </div>
  );
}
