import 'server-only';
import {and, eq, inArray, isNull, desc, asc} from 'drizzle-orm';
import {CSR_CACHE_TAGS, cachedQuery} from '../cache';
import {getDb, schema} from '../db';
import type {ProjectStatus, Sector} from '../db/schema';
import {SECTORS, READINESS} from '../db/schema';
import {PUBLIC_STATUSES} from '../workflow';
import {todayIST} from '@/lib/format';

/**
 * Read models for the public website. Only projects in PUBLIC_STATUSES are ever returned,
 * and sensitive coordinates are replaced by the block centroid before leaving the server.
 *
 * Filtering and facet counts run in memory over the (small) set of public projects so every
 * facet can show live counts for the current selection. Move to SQL aggregation if the
 * public project bank grows beyond a few thousand rows.
 */

export const PUBLIC_SORTS = {
  newest: 'Recently published',
  budget_desc: 'Budget: high to low',
  budget_asc: 'Budget: low to high',
  beneficiaries_desc: 'Most beneficiaries',
  title: 'Title A–Z',
} as const;
export type PublicSort = keyof typeof PUBLIC_SORTS;

/* ───────────── Derived filter dimensions (computed from existing columns; no schema change) ───────────── */

/** Funding status, derived from partnership records and financial reports. A project can be in more than one. */
export const FUNDING_STATUS = {
  FUNDED: {label: 'CSR funded', hint: 'A CSR partner is recorded and the commitment covers the cost (or no gap is reported).'},
  PARTLY: {label: 'Partly funded', hint: 'A CSR commitment is recorded but it is less than the cost.'},
  SEEKING: {label: 'Looking for funds', hint: 'No CSR partner or commitment is recorded yet.'},
  CONVERGENCE: {label: 'Uses a government scheme too', hint: 'Some money comes from a government scheme (scheme convergence).'},
} as const;
export type FundingStatus = keyof typeof FUNDING_STATUS;

/** Preset cost bands (estimated cost, ₹). */
export const BUDGET_BANDS = {
  lt10l: {label: 'Under ₹10 lakh', min: 0, max: 1_000_000},
  '10to25l': {label: '₹10–25 lakh', min: 1_000_000, max: 2_500_000},
  '25to50l': {label: '₹25–50 lakh', min: 2_500_000, max: 5_000_000},
  '50lto1cr': {label: '₹50 lakh–1 crore', min: 5_000_000, max: 10_000_000},
  gt1cr: {label: 'Over ₹1 crore', min: 10_000_000, max: Infinity},
} as const;
export type BudgetBand = keyof typeof BUDGET_BANDS;

/** Preset beneficiary bands (target beneficiaries). */
export const BEN_BANDS = {
  lt500: {label: 'Under 500 people', min: 0, max: 500},
  '500to2k': {label: '500–2,000 people', min: 500, max: 2_000},
  '2kto5k': {label: '2,000–5,000 people', min: 2_000, max: 5_000},
  '5kto10k': {label: '5,000–10,000 people', min: 5_000, max: 10_000},
  gt10k: {label: 'Over 10,000 people', min: 10_000, max: Infinity},
} as const;
export type BenBand = keyof typeof BEN_BANDS;

/** Work done, from the average milestone progress. */
export const PROGRESS_BANDS = {
  none: {label: 'Work not started'},
  p0to25: {label: '1–25% done'},
  p25to50: {label: '26–50% done'},
  p50to75: {label: '51–75% done'},
  p75to99: {label: '76–99% done'},
  done: {label: '100% done'},
} as const;
export type ProgressBand = keyof typeof PROGRESS_BANDS;

/** Schedule health, from project status and milestone due dates. */
export const SCHEDULE_STATUS = {
  ON_TRACK: {label: 'On track', hint: 'Work has started and no milestone is late.'},
  DELAYED: {label: 'Delayed or at risk', hint: 'The project is marked delayed, or a milestone is late or at risk.'},
  COMPLETED: {label: 'Completed', hint: 'Work is finished.'},
  NOT_STARTED: {label: 'Not started yet', hint: 'Waiting for a partner or for work to begin.'},
} as const;
export type ScheduleStatus = keyof typeof SCHEDULE_STATUS;

/** Indian financial year (April to March) for a date, e.g. "2025-26". */
export function financialYear(iso: string | Date | null | undefined): string | null {
  if (!iso) return null;
  const d = typeof iso === 'string' ? new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso) : iso;
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getUTCFullYear();
  const start = d.getUTCMonth() >= 3 ? y : y - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

function progressBand(pct: number | null): ProgressBand {
  if (pct === null || pct <= 0) return 'none';
  if (pct >= 100) return 'done';
  if (pct <= 25) return 'p0to25';
  if (pct <= 50) return 'p25to50';
  if (pct <= 75) return 'p50to75';
  return 'p75to99';
}
const bandOf = <K extends string>(bands: Record<K, {min: number; max: number}>, v: number): K | null =>
  (Object.keys(bands) as K[]).find((k) => v >= bands[k].min && v < bands[k].max) ?? null;

export interface PublicFilters {
  q?: string;
  sector: Sector[];
  block: string[]; // block names
  panchayat: string[];
  village: string[];
  dept: string[]; // department ids
  status: ProjectStatus[];
  readiness: string[];
  org: string[]; // organization ids (partners)
  agency: string[]; // implementing agency organization ids
  fy: string[]; // financial year of approval, e.g. 2025-26
  startYear: string[]; // calendar year work started
  funding: FundingStatus[];
  budgetBand: BudgetBand[];
  benBand: BenBand[];
  progress: ProgressBand[];
  schedule: ScheduleStatus[];
  budgetMin?: number;
  budgetMax?: number;
  benMin?: number;
  benMax?: number;
  from?: string; // published from (YYYY-MM-DD)
  to?: string;
  sort: PublicSort;
  page: number;
  view: 'grid' | 'list' | 'map';
}

type SP = Record<string, string | string[] | undefined>;
const arr = (v: string | string[] | undefined) => (v === undefined ? [] : (Array.isArray(v) ? v : v.split(',')).map((x) => x.trim()).filter(Boolean));
const numOrU = (v: string | string[] | undefined) => {
  const s = Array.isArray(v) ? v[0] : v;
  if (!s) return undefined;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};
const dateOrU = (v: string | string[] | undefined) => {
  const s = Array.isArray(v) ? v[0] : v;
  return s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : undefined;
};

/** Parses and whitelists URL search params. Unknown values are dropped. */
export function parsePublicFilters(sp: SP): PublicFilters {
  const one = (k: string) => (Array.isArray(sp[k]) ? (sp[k] as string[])[0] : (sp[k] as string | undefined));
  const sort = one('sort');
  const view = one('view');
  return {
    q: one('q')?.trim().slice(0, 100) || undefined,
    sector: arr(sp.sector).filter((s): s is Sector => (SECTORS as readonly string[]).includes(s)),
    block: arr(sp.block).slice(0, 10),
    panchayat: arr(sp.panchayat).slice(0, 20),
    village: arr(sp.village).slice(0, 30),
    dept: arr(sp.dept).filter((s) => /^[0-9a-f-]{36}$/i.test(s)),
    status: arr(sp.status).filter((s): s is ProjectStatus => (PUBLIC_STATUSES as readonly string[]).includes(s)),
    readiness: arr(sp.readiness).filter((s) => (READINESS as readonly string[]).includes(s)),
    org: arr(sp.org).filter((s) => /^[0-9a-f-]{36}$/i.test(s)),
    agency: arr(sp.agency).filter((s) => /^[0-9a-f-]{36}$/i.test(s)),
    fy: arr(sp.fy).filter((s) => /^\d{4}-\d{2}$/.test(s)),
    startYear: arr(sp.startYear).filter((s) => /^\d{4}$/.test(s)),
    funding: arr(sp.funding).filter((s): s is FundingStatus => s in FUNDING_STATUS),
    budgetBand: arr(sp.budgetBand).filter((s): s is BudgetBand => s in BUDGET_BANDS),
    benBand: arr(sp.benBand).filter((s): s is BenBand => s in BEN_BANDS),
    progress: arr(sp.progress).filter((s): s is ProgressBand => s in PROGRESS_BANDS),
    schedule: arr(sp.schedule).filter((s): s is ScheduleStatus => s in SCHEDULE_STATUS),
    budgetMin: numOrU(sp.budgetMin),
    budgetMax: numOrU(sp.budgetMax),
    benMin: numOrU(sp.benMin),
    benMax: numOrU(sp.benMax),
    from: dateOrU(sp.from),
    to: dateOrU(sp.to),
    sort: sort && sort in PUBLIC_SORTS ? (sort as PublicSort) : 'newest',
    page: Math.max(1, Math.floor(numOrU(sp.page) ?? 1)),
    view: view === 'list' || view === 'map' ? view : 'grid',
  };
}

const MULTI_KEYS = ['sector', 'block', 'panchayat', 'village', 'dept', 'status', 'readiness', 'org', 'agency', 'fy', 'startYear', 'funding', 'budgetBand', 'benBand', 'progress', 'schedule'] as const;
const SINGLE_KEYS = ['q', 'budgetMin', 'budgetMax', 'benMin', 'benMax', 'from', 'to'] as const;

/** Turns filters back into URL params (for drill-down links that keep the rest of the selection). */
export function filtersToParams(f: PublicFilters, omit: string[] = []): URLSearchParams {
  const p = new URLSearchParams();
  for (const k of MULTI_KEYS) if (!omit.includes(k) && f[k].length) p.set(k, f[k].join(','));
  for (const k of SINGLE_KEYS) if (!omit.includes(k) && f[k] !== undefined) p.set(k, String(f[k]));
  if (!omit.includes('sort') && f.sort !== 'newest') p.set('sort', f.sort);
  return p;
}

export interface PublicProjectRow {
  id: string;
  slug: string;
  referenceNumber: string;
  title: string;
  sector: Sector;
  status: ProjectStatus;
  readinessStatus: string;
  departmentId: string;
  departmentName: string;
  blockId: string;
  blockName: string;
  blockNameHi: string | null;
  panchayat: string | null;
  village: string | null;
  estimatedBudget: number;
  approvedBudget: number | null;
  targetBeneficiaries: number | null;
  needStatement: string;
  publishedAt: string | null;
  coverImageUrl: string | null;
  isDemo: boolean;
  /** Display coordinates. For sensitive sites this is the block centroid. */
  lat: number | null;
  lng: number | null;
  isApproxLocation: boolean;
  partnerOrgIds: string[];
  /** Organizations recorded as implementing agency in an active/completed partnership. */
  agencyOrgIds: string[];
  /** Organizations recorded as CSR funder in an active/completed partnership. */
  funderOrgIds: string[];
  approvedAt: string | null;
  startDate: string | null;
  expectedCompletionDate: string | null;
  /** Financial year of approval (falls back to publication), e.g. "2025-26". */
  fy: string | null;
  startYear: string | null;
  /** Average milestone progress (0–100), or null when no milestones are recorded. */
  progressPct: number | null;
  progressBand: ProgressBand;
  schedule: ScheduleStatus;
  funding: FundingStatus[];
  /** Totals across this project's financial reports. Separate categories; never add them together. */
  fin: {commit: number; released: number; reported: number; verified: number; other: number};
}

/** All publicly visible projects (lightweight columns). */
export async function getPublicProjectRows(): Promise<PublicProjectRow[]> {
  return cachedQuery(
    ['public-project-rows'],
    [CSR_CACHE_TAGS.projects, CSR_CACHE_TAGS.partners, CSR_CACHE_TAGS.blocks],
    300,
    getPublicProjectRowsUncached,
  );
}

async function getPublicProjectRowsUncached(): Promise<PublicProjectRow[]> {
  const db = getDb();
  const rows = await db
    .select({
      id: schema.project.id,
      slug: schema.project.slug,
      referenceNumber: schema.project.referenceNumber,
      title: schema.project.title,
      sector: schema.project.sector,
      status: schema.project.status,
      readinessStatus: schema.project.readinessStatus,
      departmentId: schema.project.departmentId,
      departmentName: schema.department.name,
      blockId: schema.project.blockId,
      blockName: schema.administrativeUnit.name,
      blockNameHi: schema.administrativeUnit.nameHi,
      blockLat: schema.administrativeUnit.centroidLat,
      blockLng: schema.administrativeUnit.centroidLng,
      panchayat: schema.project.panchayat,
      village: schema.project.village,
      estimatedBudget: schema.project.estimatedBudget,
      approvedBudget: schema.project.approvedBudget,
      targetBeneficiaries: schema.project.targetBeneficiaries,
      needStatement: schema.project.needStatement,
      publishedAt: schema.project.publishedAt,
      approvedAt: schema.project.approvedAt,
      coverImageUrl: schema.project.coverImageUrl,
      financialYear: schema.project.financialYear,
      startDate: schema.project.startDate,
      expectedCompletionDate: schema.project.expectedCompletionDate,
      isDemo: schema.project.isDemo,
      latitude: schema.project.latitude,
      longitude: schema.project.longitude,
      isLocationSensitive: schema.project.isLocationSensitive,
    })
    .from(schema.project)
    .innerJoin(schema.department, eq(schema.department.id, schema.project.departmentId))
    .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, schema.project.blockId))
    .where(and(inArray(schema.project.status, [...PUBLIC_STATUSES]), isNull(schema.project.deletedAt)));

  const ids = rows.map((r) => r.id);
  const [parties, milestones, fins] = ids.length
    ? await Promise.all([
        db
          .select({projectId: schema.partnership.projectId, organizationId: schema.partnershipParty.organizationId, partyRole: schema.partnershipParty.partyRole})
          .from(schema.partnership)
          .innerJoin(schema.partnershipParty, eq(schema.partnershipParty.partnershipId, schema.partnership.id))
          .where(and(inArray(schema.partnership.projectId, ids), inArray(schema.partnership.status, ['ACTIVE', 'COMPLETED']))),
        db
          .select({projectId: schema.milestone.projectId, status: schema.milestone.status, progressPercent: schema.milestone.progressPercent, dueDate: schema.milestone.dueDate})
          .from(schema.milestone)
          .where(inArray(schema.milestone.projectId, ids)),
        db
          .select({
            projectId: schema.financialReport.projectId,
            csrCommitment: schema.financialReport.csrCommitment,
            fundsReleased: schema.financialReport.fundsReleased,
            expenditureReported: schema.financialReport.expenditureReported,
            expenditureVerified: schema.financialReport.expenditureVerified,
            otherSchemeFunding: schema.financialReport.otherSchemeFunding,
          })
          .from(schema.financialReport)
          .where(inArray(schema.financialReport.projectId, ids)),
      ])
    : [[], [], []];
  const today = todayIST();
  const num = (v: string | null) => (v === null ? 0 : Number(v));

  return rows.map((r) => {
    const sensitive = r.isLocationSensitive || r.latitude === null || r.longitude === null;
    return {
      id: r.id,
      slug: r.slug,
      referenceNumber: r.referenceNumber,
      title: r.title,
      sector: r.sector,
      status: r.status,
      readinessStatus: r.readinessStatus,
      departmentId: r.departmentId,
      departmentName: r.departmentName,
      blockId: r.blockId,
      blockName: r.blockName,
      blockNameHi: r.blockNameHi,
      panchayat: r.panchayat,
      village: r.village,
      estimatedBudget: Number(r.estimatedBudget),
      approvedBudget: r.approvedBudget === null ? null : Number(r.approvedBudget),
      targetBeneficiaries: r.targetBeneficiaries,
      needStatement: r.needStatement,
      publishedAt: r.publishedAt ? r.publishedAt.toISOString() : null,
      coverImageUrl: r.coverImageUrl ?? null,
      isDemo: r.isDemo,
      lat: sensitive ? r.blockLat : r.latitude,
      lng: sensitive ? r.blockLng : r.longitude,
      isApproxLocation: sensitive,
      ...derived(r),
    };
  });

  /** Derived dimensions used by the deeper filters (funding, progress, schedule, years). */
  function derived(r: (typeof rows)[number]) {
    const mine = parties.filter((p) => p.projectId === r.id);
    const ms = milestones.filter((m) => m.projectId === r.id);
    const fin = {commit: 0, released: 0, reported: 0, verified: 0, other: 0};
    for (const x of fins) {
      if (x.projectId !== r.id) continue;
      fin.commit += num(x.csrCommitment);
      fin.released += num(x.fundsReleased);
      fin.reported += num(x.expenditureReported);
      fin.verified += num(x.expenditureVerified);
      fin.other += num(x.otherSchemeFunding);
    }
    const funderOrgIds = [...new Set(mine.filter((p) => p.partyRole === 'CSR_FUNDER').map((p) => p.organizationId))];
    const agencyOrgIds = [...new Set(mine.filter((p) => p.partyRole === 'IMPLEMENTING_AGENCY').map((p) => p.organizationId))];
    const cost = r.approvedBudget === null ? Number(r.estimatedBudget) : Number(r.approvedBudget);
    const funding: FundingStatus[] = [];
    if (fin.commit > 0 && fin.commit < cost * 0.95) funding.push('PARTLY');
    else if (funderOrgIds.length > 0 || fin.commit > 0) funding.push('FUNDED');
    else funding.push('SEEKING');
    if (fin.other > 0) funding.push('CONVERGENCE');

    const progressPct = ms.length ? Math.round(ms.reduce((a, m) => a + m.progressPercent, 0) / ms.length) : null;
    const late = ms.some((m) => m.status === 'DELAYED' || m.status === 'AT_RISK' || (m.status !== 'COMPLETED' && m.dueDate < today));
    const schedule: ScheduleStatus =
      r.status === 'COMPLETED' || r.status === 'CLOSED'
        ? 'COMPLETED'
        : r.status === 'DELAYED' || late
          ? 'DELAYED'
          : r.status === 'IMPLEMENTATION' || ms.some((m) => m.progressPercent > 0)
            ? 'ON_TRACK'
            : 'NOT_STARTED';
    const done = r.status === 'COMPLETED' || r.status === 'CLOSED';
    return {
      partnerOrgIds: [...new Set(mine.map((p) => p.organizationId))],
      agencyOrgIds,
      funderOrgIds,
      approvedAt: r.approvedAt ? r.approvedAt.toISOString() : null,
      startDate: r.startDate,
      expectedCompletionDate: r.expectedCompletionDate,
      fy: r.financialYear || financialYear(r.approvedAt ?? r.publishedAt),
      startYear: r.startDate ? r.startDate.slice(0, 4) : null,
      progressPct: done && progressPct === null ? 100 : progressPct,
      progressBand: done ? ('done' as const) : progressBand(progressPct),
      schedule,
      funding,
      fin,
    };
  }
}

type FacetKey =
  | 'sector'
  | 'block'
  | 'panchayat'
  | 'village'
  | 'dept'
  | 'status'
  | 'readiness'
  | 'org'
  | 'agency'
  | 'fy'
  | 'startYear'
  | 'funding'
  | 'budgetBand'
  | 'benBand'
  | 'progress'
  | 'schedule';

function matches(p: PublicProjectRow, f: PublicFilters, skip?: FacetKey): boolean {
  if (f.q) {
    const q = f.q.toLowerCase();
    const hay = `${p.title} ${p.referenceNumber} ${p.needStatement} ${p.village ?? ''} ${p.panchayat ?? ''} ${p.blockName} ${p.departmentName}`.toLowerCase();
    if (!hay.includes(q)) return false;
  }
  if (skip !== 'sector' && f.sector.length && !f.sector.includes(p.sector)) return false;
  if (skip !== 'block' && f.block.length && !f.block.includes(p.blockName)) return false;
  if (skip !== 'panchayat' && f.panchayat.length && !f.panchayat.includes(p.panchayat ?? '')) return false;
  if (skip !== 'dept' && f.dept.length && !f.dept.includes(p.departmentId)) return false;
  if (skip !== 'status' && f.status.length && !f.status.includes(p.status)) return false;
  if (skip !== 'readiness' && f.readiness.length && !f.readiness.includes(p.readinessStatus)) return false;
  if (skip !== 'org' && f.org.length && !p.partnerOrgIds.some((o) => f.org.includes(o))) return false;
  if (skip !== 'village' && f.village.length && !f.village.includes(p.village ?? '')) return false;
  if (skip !== 'agency' && f.agency.length && !p.agencyOrgIds.some((o) => f.agency.includes(o))) return false;
  if (skip !== 'fy' && f.fy.length && !f.fy.includes(p.fy ?? '')) return false;
  if (skip !== 'startYear' && f.startYear.length && !f.startYear.includes(p.startYear ?? '')) return false;
  if (skip !== 'funding' && f.funding.length && !p.funding.some((x) => f.funding.includes(x))) return false;
  if (skip !== 'budgetBand' && f.budgetBand.length && !f.budgetBand.some((b) => p.estimatedBudget >= BUDGET_BANDS[b].min && p.estimatedBudget < BUDGET_BANDS[b].max)) return false;
  if (skip !== 'benBand' && f.benBand.length && !f.benBand.some((b) => (p.targetBeneficiaries ?? 0) >= BEN_BANDS[b].min && (p.targetBeneficiaries ?? 0) < BEN_BANDS[b].max)) return false;
  if (skip !== 'progress' && f.progress.length && !f.progress.includes(p.progressBand)) return false;
  if (skip !== 'schedule' && f.schedule.length && !f.schedule.includes(p.schedule)) return false;
  if (f.budgetMin !== undefined && p.estimatedBudget < f.budgetMin) return false;
  if (f.budgetMax !== undefined && p.estimatedBudget > f.budgetMax) return false;
  if (f.benMin !== undefined && (p.targetBeneficiaries ?? 0) < f.benMin) return false;
  if (f.benMax !== undefined && (p.targetBeneficiaries ?? 0) > f.benMax) return false;
  if (f.from && (!p.publishedAt || String(p.publishedAt).slice(0, 10) < f.from)) return false;
  if (f.to && (!p.publishedAt || String(p.publishedAt).slice(0, 10) > f.to)) return false;
  return true;
}

export interface FacetOption {
  value: string;
  label: string;
  secondary?: string;
  count: number;
}

export const PAGE_SIZE = 9;

export async function searchPublicProjects(f: PublicFilters) {
  const [all, orgs] = await Promise.all([getPublicProjectRows(), getVerifiedPartnerOrgs()]);
  const filtered = all.filter((p) => matches(p, f));
  const sorted = [...filtered].sort((a, b) => {
    switch (f.sort) {
      case 'budget_desc':
        return b.estimatedBudget - a.estimatedBudget;
      case 'budget_asc':
        return a.estimatedBudget - b.estimatedBudget;
      case 'beneficiaries_desc':
        return (b.targetBeneficiaries ?? 0) - (a.targetBeneficiaries ?? 0);
      case 'title':
        return a.title.localeCompare(b.title);
      default:
        return String(b.publishedAt ?? '').localeCompare(String(a.publishedAt ?? ''));
    }
  });

  // Facet counts: each facet is counted with every OTHER filter applied (standard faceted search).
  const countBy = (key: FacetKey, getter: (p: PublicProjectRow) => string[]) => {
    const m = new Map<string, number>();
    for (const p of all) {
      if (!matches(p, f, key)) continue;
      for (const v of getter(p)) if (v) m.set(v, (m.get(v) ?? 0) + 1);
    }
    return m;
  };
  const sectorCounts = countBy('sector', (p) => [p.sector]);
  const blockCounts = countBy('block', (p) => [p.blockName]);
  const panchayatCounts = countBy('panchayat', (p) => [p.panchayat ?? '']);
  const deptCounts = countBy('dept', (p) => [p.departmentId]);
  const statusCounts = countBy('status', (p) => [p.status]);
  const readinessCounts = countBy('readiness', (p) => [p.readinessStatus]);
  const orgCounts = countBy('org', (p) => p.partnerOrgIds);
  const villageCounts = countBy('village', (p) => [p.village ?? '']);
  const agencyCounts = countBy('agency', (p) => p.agencyOrgIds);
  const fyCounts = countBy('fy', (p) => [p.fy ?? '']);
  const startYearCounts = countBy('startYear', (p) => [p.startYear ?? '']);
  const fundingCounts = countBy('funding', (p) => p.funding);
  const budgetBandCounts = countBy('budgetBand', (p) => [bandOf(BUDGET_BANDS, p.estimatedBudget) ?? '']);
  const benBandCounts = countBy('benBand', (p) => [bandOf(BEN_BANDS, p.targetBeneficiaries ?? 0) ?? '']);
  const progressCounts = countBy('progress', (p) => [p.progressBand]);
  const scheduleCounts = countBy('schedule', (p) => [p.schedule]);

  const blocks = await getBlocks();
  const depts = [...new Map(all.map((p) => [p.departmentId, p.departmentName])).entries()];
  // Panchayat facet narrows to selected blocks (drill-down district → block → panchayat).
  const panchayats = [
    ...new Map(all.filter((p) => p.panchayat && (!f.block.length || f.block.includes(p.blockName))).map((p) => [p.panchayat!, p.blockName])).entries(),
  ].sort((a, b) => a[0].localeCompare(b[0]));
  // Village facet narrows to selected blocks and panchayats (district → block → panchayat → village).
  const villages = [
    ...new Map(
      all
        .filter((p) => p.village && (!f.block.length || f.block.includes(p.blockName)) && (!f.panchayat.length || f.panchayat.includes(p.panchayat ?? '')))
        .map((p) => [p.village!, p.panchayat && p.panchayat !== p.village ? `${p.panchayat}, ${p.blockName}` : p.blockName]),
    ).entries(),
  ].sort((a, b) => a[0].localeCompare(b[0]));
  const agencies = orgs.filter((o) => o.kind === 'IMPLEMENTING_AGENCY');
  const years = (vals: Array<string | null>) => [...new Set(vals.filter((v): v is string => Boolean(v)))].sort().reverse();

  const facets = {
    sector: SECTORS.map((s) => ({value: s, label: s, count: sectorCounts.get(s) ?? 0})),
    block: blocks.map((b) => ({value: b.name, label: b.name, secondary: b.nameHi ?? undefined, count: blockCounts.get(b.name) ?? 0})),
    panchayat: panchayats.map(([name, block]) => ({value: name, label: name, secondary: block, count: panchayatCounts.get(name) ?? 0})),
    dept: depts.map(([id, name]) => ({value: id, label: name, count: deptCounts.get(id) ?? 0})).sort((a, b) => a.label.localeCompare(b.label)),
    status: PUBLIC_STATUSES.map((s) => ({value: s, label: s, count: statusCounts.get(s) ?? 0})),
    readiness: READINESS.map((r) => ({value: r, label: r, count: readinessCounts.get(r) ?? 0})),
    org: orgs.map((o) => ({value: o.id, label: o.name, count: orgCounts.get(o.id) ?? 0})).filter((o) => o.count > 0 || f.org.includes(o.value)),
    village: villages.map(([name, where]) => ({value: name, label: name, secondary: where, count: villageCounts.get(name) ?? 0})),
    agency: agencies.map((o) => ({value: o.id, label: o.name, count: agencyCounts.get(o.id) ?? 0})).filter((o) => o.count > 0 || f.agency.includes(o.value)),
    fy: years([...all.map((p) => p.fy), ...f.fy]).map((y) => ({value: y, label: `FY ${y}`, count: fyCounts.get(y) ?? 0})),
    startYear: years([...all.map((p) => p.startYear), ...f.startYear]).map((y) => ({value: y, label: y, count: startYearCounts.get(y) ?? 0})),
    funding: (Object.keys(FUNDING_STATUS) as FundingStatus[]).map((k) => ({value: k, label: FUNDING_STATUS[k].label, count: fundingCounts.get(k) ?? 0})),
    budgetBand: (Object.keys(BUDGET_BANDS) as BudgetBand[]).map((k) => ({value: k, label: BUDGET_BANDS[k].label, count: budgetBandCounts.get(k) ?? 0})),
    benBand: (Object.keys(BEN_BANDS) as BenBand[]).map((k) => ({value: k, label: BEN_BANDS[k].label, count: benBandCounts.get(k) ?? 0})),
    progress: (Object.keys(PROGRESS_BANDS) as ProgressBand[]).map((k) => ({value: k, label: PROGRESS_BANDS[k].label, count: progressCounts.get(k) ?? 0})),
    schedule: (Object.keys(SCHEDULE_STATUS) as ScheduleStatus[]).map((k) => ({value: k, label: SCHEDULE_STATUS[k].label, count: scheduleCounts.get(k) ?? 0})),
  } satisfies Record<FacetKey, FacetOption[]>;

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const page = Math.min(f.page, totalPages);
  return {
    total: sorted.length,
    totalAll: all.length,
    page,
    totalPages,
    items: f.view === 'map' ? sorted : sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    allMatching: sorted,
    facets,
    totals: {
      estimated: filtered.reduce((s, p) => s + p.estimatedBudget, 0),
      beneficiaries: filtered.reduce((s, p) => s + (p.targetBeneficiaries ?? 0), 0),
    },
  };
}

export async function getBlocks() {
  return cachedQuery(['blocks'], [CSR_CACHE_TAGS.blocks], 3600, () =>
    getDb()
      .select({
        id: schema.administrativeUnit.id,
        name: schema.administrativeUnit.name,
        nameHi: schema.administrativeUnit.nameHi,
        lat: schema.administrativeUnit.centroidLat,
        lng: schema.administrativeUnit.centroidLng,
        isVerified: schema.administrativeUnit.isVerified,
        source: schema.administrativeUnit.source,
      })
      .from(schema.administrativeUnit)
      .where(eq(schema.administrativeUnit.unitType, 'BLOCK'))
      .orderBy(asc(schema.administrativeUnit.name)),
  );
}

export async function getVerifiedPartnerOrgs() {
  return cachedQuery(['verified-partner-orgs'], [CSR_CACHE_TAGS.partners], 300, async () => {
    const rows = await getDb()
      .select({
        id: schema.organization.id,
        kind: schema.organization.kind,
        organizationType: schema.organization.organizationType,
        displayName: schema.organization.displayName,
        legalName: schema.organization.legalName,
        website: schema.organization.website,
        sectors: schema.organization.sectorsOfInterest,
        blocks: schema.organization.blockPreferences,
        verifiedAt: schema.organization.verifiedAt,
        isDemo: schema.organization.isDemo,
        experienceSummary: schema.organization.experienceSummary,
      })
      .from(schema.organization)
      .where(and(eq(schema.organization.verificationStatus, 'VERIFIED'), isNull(schema.organization.deletedAt)))
      .orderBy(asc(schema.organization.legalName));
    return rows.map((r) => ({...r, name: r.displayName ?? r.legalName}));
  });
}

/** Full public detail for one project, or null if not public. */
export async function getPublicProjectBySlug(slug: string) {
  return cachedQuery(
    ['public-project-by-slug', slug],
    [CSR_CACHE_TAGS.projects, CSR_CACHE_TAGS.project(slug), CSR_CACHE_TAGS.partners],
    300,
    () => getPublicProjectBySlugUncached(slug),
  );
}

async function getPublicProjectBySlugUncached(slug: string) {
  const db = getDb();
  const [p] = await db
    .select()
    .from(schema.project)
    .where(and(eq(schema.project.slug, slug), isNull(schema.project.deletedAt)));
  if (!p || !(PUBLIC_STATUSES as readonly string[]).includes(p.status)) return null;
  const [[dept], [block], milestones, history, docs, partnerships] = await Promise.all([
    db.select().from(schema.department).where(eq(schema.department.id, p.departmentId)),
    db.select().from(schema.administrativeUnit).where(eq(schema.administrativeUnit.id, p.blockId)),
    db.select().from(schema.milestone).where(eq(schema.milestone.projectId, p.id)).orderBy(asc(schema.milestone.sortOrder), asc(schema.milestone.dueDate)),
    db
      .select({toStatus: schema.projectStatusHistory.toStatus, createdAt: schema.projectStatusHistory.createdAt})
      .from(schema.projectStatusHistory)
      .where(eq(schema.projectStatusHistory.projectId, p.id))
      .orderBy(asc(schema.projectStatusHistory.createdAt)),
    db
      .select({
        id: schema.document.id,
        title: schema.document.title,
        documentType: schema.document.documentType,
        fileName: schema.document.fileName,
        sizeBytes: schema.document.sizeBytes,
        version: schema.document.version,
        createdAt: schema.document.createdAt,
      })
      .from(schema.document)
      .where(and(eq(schema.document.projectId, p.id), eq(schema.document.classification, 'PUBLIC'), isNull(schema.document.deletedAt)))
      .orderBy(desc(schema.document.createdAt)),
    db
      .select({
        id: schema.partnership.id,
        status: schema.partnership.status,
        effectiveDate: schema.partnership.effectiveDate,
        orgName: schema.organization.displayName,
        legalName: schema.organization.legalName,
        partyRole: schema.partnershipParty.partyRole,
        orgVerification: schema.organization.verificationStatus,
      })
      .from(schema.partnership)
      .innerJoin(schema.partnershipParty, eq(schema.partnershipParty.partnershipId, schema.partnership.id))
      .innerJoin(schema.organization, eq(schema.organization.id, schema.partnershipParty.organizationId))
      .where(and(eq(schema.partnership.projectId, p.id), inArray(schema.partnership.status, ['ACTIVE', 'COMPLETED']))),
  ]);
  const indicators = await getPublicIndicators([p.id]);
  const sensitive = p.isLocationSensitive || p.latitude === null;
  return {
    project: {
      ...p,
      // Never send exact coordinates for sensitive sites.
      latitude: sensitive ? (block?.centroidLat ?? null) : p.latitude,
      longitude: sensitive ? (block?.centroidLng ?? null) : p.longitude,
    },
    isApproxLocation: sensitive,
    department: dept ?? null,
    block: block ?? null,
    milestones,
    history,
    documents: docs,
    partners: partnerships.filter((x) => x.orgVerification === 'VERIFIED').map((x) => ({...x, name: x.orgName ?? x.legalName})),
    indicators,
  };
}

/** Indicators with their latest ACCEPTED observation, for public projects only. */
export async function getPublicIndicators(projectIds?: string[]) {
  const key = projectIds ? [...projectIds].sort().join(',') : 'all';
  return cachedQuery(
    ['public-indicators', key],
    [CSR_CACHE_TAGS.projects],
    300,
    () => getPublicIndicatorsUncached(projectIds),
  );
}

async function getPublicIndicatorsUncached(projectIds?: string[]) {
  const db = getDb();
  const publicIds = projectIds ?? (await getPublicProjectRows()).map((p) => p.id);
  if (publicIds.length === 0) return [];
  const indicators = await db
    .select({
      id: schema.impactIndicator.id,
      projectId: schema.impactIndicator.projectId,
      projectTitle: schema.project.title,
      projectSlug: schema.project.slug,
      sector: schema.project.sector,
      status: schema.project.status,
      name: schema.impactIndicator.name,
      definition: schema.impactIndicator.definition,
      unit: schema.impactIndicator.unit,
      baseline: schema.impactIndicator.baseline,
      target: schema.impactIndicator.target,
      methodology: schema.impactIndicator.methodology,
      source: schema.impactIndicator.source,
      frequency: schema.impactIndicator.frequency,
    })
    .from(schema.impactIndicator)
    .innerJoin(schema.project, eq(schema.project.id, schema.impactIndicator.projectId))
    .where(and(inArray(schema.impactIndicator.projectId, publicIds), inArray(schema.project.status, [...PUBLIC_STATUSES])));
  if (indicators.length === 0) return [];
  const obs = await db
    .select()
    .from(schema.impactObservation)
    .where(
      and(
        inArray(
          schema.impactObservation.indicatorId,
          indicators.map((i) => i.id),
        ),
        eq(schema.impactObservation.reviewStatus, 'ACCEPTED'),
      ),
    )
    .orderBy(desc(schema.impactObservation.periodEnd));
  return indicators.map((i) => {
    const latest = obs.find((o) => o.indicatorId === i.id);
    return {
      ...i,
      baseline: i.baseline === null ? null : Number(i.baseline),
      target: i.target === null ? null : Number(i.target),
      actual: latest ? Number(latest.actualValue) : null,
      periodStart: latest?.periodStart ?? null,
      periodEnd: latest?.periodEnd ?? null,
      evidenceSource: latest?.evidenceSource ?? null,
      isDemo: latest?.isDemo ?? true,
    };
  });
}

/** District-level public statistics, each with a definition. */
export async function getPublicStats() {
  return cachedQuery(
    ['public-stats'],
    [CSR_CACHE_TAGS.stats, CSR_CACHE_TAGS.projects, CSR_CACHE_TAGS.partners, CSR_CACHE_TAGS.blocks],
    300,
    getPublicStatsUncached,
  );
}

async function getPublicStatsUncached() {
  const db = getDb();
  const [rows, orgs, fin, blocks] = await Promise.all([
    getPublicProjectRows(),
    getVerifiedPartnerOrgs(),
    db
      .select({
        projectId: schema.financialReport.projectId,
        csrCommitment: schema.financialReport.csrCommitment,
        fundsReleased: schema.financialReport.fundsReleased,
        expenditureReported: schema.financialReport.expenditureReported,
        expenditureVerified: schema.financialReport.expenditureVerified,
        otherSchemeFunding: schema.financialReport.otherSchemeFunding,
        isDemo: schema.financialReport.isDemo,
      })
      .from(schema.financialReport),
    getBlocks(),
  ]);
  const publicIds = new Set(rows.map((r) => r.id));
  const f = fin.filter((x) => publicIds.has(x.projectId));
  const sum = (k: keyof (typeof f)[number]) => f.reduce((s, x) => s + (x[k] === null || typeof x[k] === 'boolean' ? 0 : Number(x[k])), 0);
  const participating = new Set(rows.flatMap((r) => r.partnerOrgIds));
  const implementing: ProjectStatus[] = ['IMPLEMENTATION', 'DELAYED'];
  const partnershipStages: ProjectStatus[] = ['INTEREST_RECEIVED', 'PARTNERSHIP_IN_PROGRESS', 'PARTNERSHIP_FORMALIZED'];
  const anyDemo = rows.some((r) => r.isDemo) || f.some((x) => x.isDemo);

  const byBlock = blocks.map((b) => {
    const inBlock = rows.filter((r) => r.blockId === b.id);
    return {
      ...b,
      projects: inBlock.length,
      open: inBlock.filter((r) => r.status === 'PUBLISHED' || r.status === 'INTEREST_RECEIVED').length,
      implementing: inBlock.filter((r) => implementing.includes(r.status)).length,
      completed: inBlock.filter((r) => r.status === 'COMPLETED' || r.status === 'CLOSED').length,
      estimated: inBlock.reduce((s, r) => s + r.estimatedBudget, 0),
      beneficiaries: inBlock.reduce((s, r) => s + (r.targetBeneficiaries ?? 0), 0),
    };
  });
  const bySector = SECTORS.map((s) => {
    const inS = rows.filter((r) => r.sector === s);
    return {sector: s, projects: inS.length, estimated: inS.reduce((a, r) => a + r.estimatedBudget, 0), beneficiaries: inS.reduce((a, r) => a + (r.targetBeneficiaries ?? 0), 0)};
  });
  const byStatus = PUBLIC_STATUSES.map((s) => ({status: s, projects: rows.filter((r) => r.status === s).length}));
  const deptMap = new Map<string, {id: string; name: string; projects: number; estimated: number}>();
  for (const r of rows) {
    const d = deptMap.get(r.departmentId) ?? {id: r.departmentId, name: r.departmentName, projects: 0, estimated: 0};
    d.projects += 1;
    d.estimated += r.estimatedBudget;
    deptMap.set(r.departmentId, d);
  }

  return {
    anyDemo,
    publishedProjects: rows.length,
    openForPartnership: rows.filter((r) => r.status === 'PUBLISHED' || r.status === 'INTEREST_RECEIVED').length,
    inPartnership: rows.filter((r) => partnershipStages.includes(r.status)).length,
    underImplementation: rows.filter((r) => implementing.includes(r.status)).length,
    completed: rows.filter((r) => r.status === 'COMPLETED' || r.status === 'CLOSED').length,
    participatingOrganizations: participating.size,
    verifiedOrganizations: orgs.length,
    targetBeneficiaries: rows.reduce((s, r) => s + (r.targetBeneficiaries ?? 0), 0),
    finance: {
      estimated: rows.reduce((s, r) => s + r.estimatedBudget, 0),
      approved: rows.reduce((s, r) => s + (r.approvedBudget ?? 0), 0),
      csrCommitment: sum('csrCommitment'),
      fundsReleased: sum('fundsReleased'),
      expenditureReported: sum('expenditureReported'),
      expenditureVerified: sum('expenditureVerified'),
      otherSchemeFunding: sum('otherSchemeFunding'),
    },
    byBlock,
    bySector,
    byStatus,
    byDepartment: [...deptMap.values()].sort((a, b) => b.projects - a.projects),
  };
}

/** Completed projects with accepted impact results — used as illustrative success stories. */
export async function getSuccessStories() {
  const rows = (await getPublicProjectRows()).filter((r) => r.status === 'COMPLETED' || r.status === 'CLOSED');
  const indicators = await getPublicIndicators(rows.map((r) => r.id));
  return rows.map((r) => ({...r, indicators: indicators.filter((i) => i.projectId === r.id && i.actual !== null)}));
}

/**
 * Drill-down analytics for the public impact dashboard.
 * Level follows the filters: district (no block) → block (one block) → panchayat (one panchayat) → projects.
 */
export async function getImpactAnalytics(f: PublicFilters) {
  const db = getDb();
  const [all, blocks] = await Promise.all([getPublicProjectRows(), getBlocks()]);
  const rows = all.filter((p) => matches(p, f));
  const ids = rows.map((r) => r.id);
  const [fin, indicators] = await Promise.all([
    ids.length
      ? db
          .select({
            projectId: schema.financialReport.projectId,
            periodEnd: schema.financialReport.periodEnd,
            csrCommitment: schema.financialReport.csrCommitment,
            fundsReleased: schema.financialReport.fundsReleased,
            expenditureReported: schema.financialReport.expenditureReported,
            expenditureVerified: schema.financialReport.expenditureVerified,
            otherSchemeFunding: schema.financialReport.otherSchemeFunding,
          })
          .from(schema.financialReport)
          .where(inArray(schema.financialReport.projectId, ids))
      : Promise.resolve([]),
    ids.length ? getPublicIndicators(ids) : Promise.resolve([]),
  ]);
  const n = (v: string | null) => (v === null ? 0 : Number(v));
  const finByProject = new Map<string, {commit: number; released: number; reported: number; verified: number; other: number}>();
  for (const x of fin) {
    const a = finByProject.get(x.projectId) ?? {commit: 0, released: 0, reported: 0, verified: 0, other: 0};
    a.commit += n(x.csrCommitment);
    a.released += n(x.fundsReleased);
    a.reported += n(x.expenditureReported);
    a.verified += n(x.expenditureVerified);
    a.other += n(x.otherSchemeFunding);
    finByProject.set(x.projectId, a);
  }
  const finOf = (r: PublicProjectRow) => finByProject.get(r.id) ?? {commit: 0, released: 0, reported: 0, verified: 0, other: 0};

  const level: 'district' | 'block' | 'panchayat' = f.panchayat.length === 1 ? 'panchayat' : f.block.length === 1 ? 'block' : 'district';
  type Geo = {key: string; label: string; secondary?: string; projects: number; estimated: number; commitment: number; verified: number; beneficiaries: number; href: string};
  const qs = (extra: Record<string, string>) => {
    const p = filtersToParams(f, ['block', 'panchayat', 'village', 'q', 'sort', 'page', 'view']);
    for (const [k, v] of Object.entries(extra)) p.set(k, v);
    return p.toString();
  };
  const geo: Geo[] =
    level === 'district'
      ? blocks.map((b) => {
          const inB = rows.filter((r) => r.blockId === b.id);
          return {
            key: b.name,
            label: b.name,
            secondary: b.nameHi ?? undefined,
            projects: inB.length,
            estimated: inB.reduce((s, r) => s + r.estimatedBudget, 0),
            commitment: inB.reduce((s, r) => s + finOf(r).commit, 0),
            verified: inB.reduce((s, r) => s + finOf(r).verified, 0),
            beneficiaries: inB.reduce((s, r) => s + (r.targetBeneficiaries ?? 0), 0),
            href: `/impact?${qs({block: b.name})}`,
          };
        })
      : [...new Set(rows.map((r) => (level === 'block' ? (r.panchayat ?? '—') : (r.village ?? '—'))))].map((name) => {
          const inG = rows.filter((r) => (level === 'block' ? (r.panchayat ?? '—') : (r.village ?? '—')) === name);
          return {
            key: name,
            label: name,
            projects: inG.length,
            estimated: inG.reduce((s, r) => s + r.estimatedBudget, 0),
            commitment: inG.reduce((s, r) => s + finOf(r).commit, 0),
            verified: inG.reduce((s, r) => s + finOf(r).verified, 0),
            beneficiaries: inG.reduce((s, r) => s + (r.targetBeneficiaries ?? 0), 0),
            href:
              level === 'block'
                ? `/impact?${qs({block: f.block[0], panchayat: name})}`
                : `/projects?${qs({block: f.block[0] ?? '', panchayat: f.panchayat[0]})}`,
          };
        });

  const bySector = SECTORS.map((s) => {
    const inS = rows.filter((r) => r.sector === s);
    return {
      sector: s,
      projects: inS.length,
      estimated: inS.reduce((a, r) => a + r.estimatedBudget, 0),
      commitment: inS.reduce((a, r) => a + finOf(r).commit, 0),
      verified: inS.reduce((a, r) => a + finOf(r).verified, 0),
      beneficiaries: inS.reduce((a, r) => a + (r.targetBeneficiaries ?? 0), 0),
    };
  }).filter((s) => s.projects > 0 || f.sector.includes(s.sector));
  const byStatus = PUBLIC_STATUSES.map((s) => ({status: s, projects: rows.filter((r) => r.status === s).length}));
  const deptMap = new Map<string, {id: string; name: string; projects: number; estimated: number}>();
  for (const r of rows) {
    const d = deptMap.get(r.departmentId) ?? {id: r.departmentId, name: r.departmentName, projects: 0, estimated: 0};
    d.projects += 1;
    d.estimated += r.estimatedBudget;
    deptMap.set(r.departmentId, d);
  }
  const finance = rows.reduce(
    (a, r) => {
      const x = finOf(r);
      a.estimated += r.estimatedBudget;
      a.approved += r.approvedBudget ?? 0;
      a.commit += x.commit;
      a.released += x.released;
      a.reported += x.reported;
      a.verified += x.verified;
      a.other += x.other;
      return a;
    },
    {estimated: 0, approved: 0, commit: 0, released: 0, reported: 0, verified: 0, other: 0},
  );
  const projectsTable = rows
    .map((r) => ({...r, fin: finOf(r)}))
    .sort((a, b) => b.estimatedBudget - a.estimatedBudget);

  // DMF-style summary: projects approved vs completed and money at each step, by financial year and by block.
  type Summary = {key: string; label: string; approved: number; ongoing: number; completed: number; delayed: number; commit: number; released: number; reported: number; verified: number};
  const summarise = (key: string, label: string, list: PublicProjectRow[]): Summary => {
    const x: Summary = {key, label, approved: list.length, ongoing: 0, completed: 0, delayed: 0, commit: 0, released: 0, reported: 0, verified: 0};
    for (const r of list) {
      if (r.schedule === 'COMPLETED') x.completed += 1;
      else if (r.schedule === 'ON_TRACK' || r.schedule === 'DELAYED') x.ongoing += 1;
      if (r.schedule === 'DELAYED') x.delayed += 1;
      const m = finOf(r);
      x.commit += m.commit;
      x.released += m.released;
      x.reported += m.reported;
      x.verified += m.verified;
    }
    return x;
  };
  const fys = [...new Set(rows.map((r) => r.fy ?? '—'))].sort().reverse();
  const summary = {
    total: summarise('all', 'All years', rows),
    byYear: fys.map((y) => summarise(y, y === '—' ? 'Year not recorded' : `FY ${y}`, rows.filter((r) => (r.fy ?? '—') === y))),
    byBlock: blocks.map((b) => summarise(b.name, b.name, rows.filter((r) => r.blockId === b.id))).filter((b) => b.approved > 0 || level === 'district'),
  };

  return {
    level,
    summary,
    total: rows.length,
    totalAll: all.length,
    anyDemo: rows.some((r) => r.isDemo),
    geo,
    bySector,
    byStatus,
    byDepartment: [...deptMap.values()].sort((a, b) => b.projects - a.projects),
    finance,
    beneficiaries: rows.reduce((s, r) => s + (r.targetBeneficiaries ?? 0), 0),
    indicators,
    projects: projectsTable,
    blocks,
  };
}
