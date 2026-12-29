import 'server-only';
import {and, desc, eq, inArray, isNull} from 'drizzle-orm';
import {getDb, schema} from '../db';
import {PROJECT_STATUSES, READINESS, SECTORS, type ProjectStatus, type Sector} from '../db/schema';
import {STATUS_META, LIFECYCLE_STAGES, PUBLIC_STATUSES} from '../workflow';
import {SECTOR_META} from '@/lib/format';
import {NO_FINANCE, latestFinanceByProject, withLedgerReleases} from '@/lib/latest-finance';
import {getLedgerReleases} from './ledger-releases';

/**
 * Analytics engine for the drill-down explorer, dashboards and reports.
 *
 * District-scale data (hundreds to low thousands of projects) is loaded once per request and
 * aggregated in memory — simple, transparent and fast enough. Move aggregation into SQL views
 * if the project bank grows beyond ~20k records.
 *
 * Measure definitions are part of the output so every number on screen states what it counts.
 */

/* ───────────────────────── Fact model ───────────────────────── */

export interface ProjectFact {
  id: string;
  referenceNumber: string;
  slug: string;
  title: string;
  sector: Sector;
  subsector: string | null;
  status: ProjectStatus;
  stage: string;
  readiness: string;
  departmentId: string;
  departmentName: string;
  blockId: string;
  blockName: string;
  panchayat: string | null;
  village: string | null;
  isDemo: boolean;
  isLocationSensitive: boolean;
  latitude: number | null;
  longitude: number | null;
  createdAt: string;
  approvedAt: string | null;
  publishedAt: string | null;
  estimatedBudget: number;
  approvedBudget: number | null;
  csrCommitment: number | null;
  fundsReleased: number | null;
  expenditureReported: number | null;
  expenditureVerified: number | null;
  otherSchemeFunding: number | null;
  targetBeneficiaries: number | null;
  milestonesTotal: number;
  milestonesCompleted: number;
  milestonesDelayed: number;
  indicatorsWithTarget: number;
  indicatorAchievementSum: number; // sum of min(actual/target, 1) for indicators with an accepted observation
  funders: Array<{id: string; name: string}>;
  agencies: Array<{id: string; name: string}>;
  interestCount: number;
}

const num = (v: string | null | undefined) => (v === null || v === undefined || v === '' ? null : Number(v));

export async function loadProjectFacts(opts: {publicOnly?: boolean} = {}): Promise<ProjectFact[]> {
  const db = getDb();
  const conds = [isNull(schema.project.deletedAt)];
  if (opts.publicOnly) conds.push(inArray(schema.project.status, [...PUBLIC_STATUSES]));
  const [projects, fins, milestones, indicators, observations, parties, interests, ledgerReleases] = await Promise.all([
    db
      .select({
        p: schema.project,
        deptName: schema.department.name,
        blockName: schema.administrativeUnit.name,
      })
      .from(schema.project)
      .innerJoin(schema.department, eq(schema.department.id, schema.project.departmentId))
      .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, schema.project.blockId))
      .where(and(...conds)),
    db
      .select()
      .from(schema.financialReport)
      .where(inArray(schema.financialReport.status, ['SUBMITTED', 'ACCEPTED', 'VERIFIED']))
      .orderBy(desc(schema.financialReport.periodEnd), desc(schema.financialReport.createdAt)),
    db.select({projectId: schema.milestone.projectId, status: schema.milestone.status}).from(schema.milestone),
    db.select({id: schema.impactIndicator.id, projectId: schema.impactIndicator.projectId, target: schema.impactIndicator.target}).from(schema.impactIndicator),
    db
      .select({indicatorId: schema.impactObservation.indicatorId, actual: schema.impactObservation.actualValue, periodEnd: schema.impactObservation.periodEnd})
      .from(schema.impactObservation)
      .where(eq(schema.impactObservation.reviewStatus, 'ACCEPTED'))
      .orderBy(desc(schema.impactObservation.periodEnd)),
    db
      .select({
        projectId: schema.partnership.projectId,
        orgId: schema.organization.id,
        orgName: schema.organization.displayName,
        legalName: schema.organization.legalName,
        partyRole: schema.partnershipParty.partyRole,
      })
      .from(schema.partnershipParty)
      .innerJoin(schema.partnership, eq(schema.partnership.id, schema.partnershipParty.partnershipId))
      .innerJoin(schema.organization, eq(schema.organization.id, schema.partnershipParty.organizationId))
      .where(inArray(schema.partnership.status, ['ACTIVE', 'COMPLETED'])),
    db.select({projectId: schema.partnerInterest.projectId}).from(schema.partnerInterest),
    getLedgerReleases(),
  ]);

  const finByProject = withLedgerReleases(latestFinanceByProject(fins), ledgerReleases);
  const isFilled = (projectId: string, field: 'csrCommitment' | 'fundsReleased' | 'expenditureReported' | 'expenditureVerified' | 'otherSchemeFunding') =>
    fins.some((f) => f.projectId === projectId && f[field] !== null);
  const latestObs = new Map<string, number>();
  for (const o of observations) if (!latestObs.has(o.indicatorId)) latestObs.set(o.indicatorId, Number(o.actual));

  return projects.map(({p, deptName, blockName}) => {
    const fin = finByProject.get(p.id) ?? NO_FINANCE;
    // Null means nobody has reported the figure yet, which the coverage counts keep apart from zero.
    const known = (field: Parameters<typeof isFilled>[1], value: number) => (isFilled(p.id, field) ? value : null);
    const ms = milestones.filter((m) => m.projectId === p.id);
    const inds = indicators.filter((i) => i.projectId === p.id && Number(i.target) > 0);
    let achieved = 0;
    let withObs = 0;
    for (const i of inds) {
      const a = latestObs.get(i.id);
      if (a === undefined) continue;
      withObs++;
      achieved += Math.min(a / Number(i.target), 1);
    }
    const pp = parties.filter((x) => x.projectId === p.id);
    const uniq = (rows: typeof pp) => [...new Map(rows.map((r) => [r.orgId, {id: r.orgId, name: r.orgName ?? r.legalName}])).values()];
    return {
      id: p.id,
      referenceNumber: p.referenceNumber,
      slug: p.slug,
      title: p.title,
      sector: p.sector,
      subsector: p.subsector,
      status: p.status,
      stage: STATUS_META[p.status].stage,
      readiness: p.readinessStatus,
      departmentId: p.departmentId,
      departmentName: deptName,
      blockId: p.blockId,
      blockName,
      panchayat: p.panchayat,
      village: p.village,
      isDemo: p.isDemo,
      isLocationSensitive: p.isLocationSensitive,
      latitude: p.latitude,
      longitude: p.longitude,
      createdAt: p.createdAt.toISOString(),
      approvedAt: p.approvedAt?.toISOString() ?? null,
      publishedAt: p.publishedAt?.toISOString() ?? null,
      estimatedBudget: Number(p.estimatedBudget),
      approvedBudget: num(p.approvedBudget),
      csrCommitment: known('csrCommitment', fin.commit),
      fundsReleased: fin.released > 0 ? fin.released : known('fundsReleased', fin.released),
      expenditureReported: known('expenditureReported', fin.reported),
      expenditureVerified: known('expenditureVerified', fin.verified),
      otherSchemeFunding: known('otherSchemeFunding', fin.other),
      targetBeneficiaries: p.targetBeneficiaries,
      milestonesTotal: ms.length,
      milestonesCompleted: ms.filter((m) => m.status === 'COMPLETED').length,
      milestonesDelayed: ms.filter((m) => m.status === 'DELAYED').length,
      indicatorsWithTarget: withObs,
      indicatorAchievementSum: achieved,
      funders: uniq(pp.filter((x) => x.partyRole === 'CSR_FUNDER')),
      agencies: uniq(pp.filter((x) => x.partyRole === 'IMPLEMENTING_AGENCY')),
      interestCount: interests.filter((i) => i.projectId === p.id).length,
    };
  });
}

/* ───────────────────────── Periods ───────────────────────── */

export type DateBasis = 'created' | 'approved' | 'published';
export const DATE_BASIS_LABEL: Record<DateBasis, string> = {
  created: 'Date proposal was created',
  approved: 'Date of competent-authority approval',
  published: 'Date published to the directory',
};

/** Indian financial year (April–March): "2025-26". */
export function financialYear(iso: string): string {
  const d = new Date(iso);
  const y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
}
/** FY quarter: Q1 = Apr–Jun … Q4 = Jan–Mar. */
export function fyQuarter(iso: string): string {
  const m = new Date(iso).getMonth();
  return `Q${m >= 3 ? Math.floor((m - 3) / 3) + 1 : 4}`;
}
export const factDate = (f: ProjectFact, basis: DateBasis) => (basis === 'created' ? f.createdAt : basis === 'approved' ? f.approvedAt : f.publishedAt);

/* ───────────────────────── Filters ───────────────────────── */

export interface AnalyticsFilters {
  sector: Sector[];
  block: string[]; // block names
  department: string[]; // department ids
  status: ProjectStatus[];
  stage: string[];
  readiness: string[];
  org: string[]; // organization ids (funder or agency)
  fy: string[];
  basis: DateBasis;
  budgetMin: number | null;
  budgetMax: number | null;
  q: string;
}

type SP = Record<string, string | string[] | undefined>;
const list = (sp: SP, k: string) =>
  ([] as string[])
    .concat(sp[k] ?? [])
    .flatMap((v) => v.split(','))
    .map((v) => v.trim())
    .filter(Boolean);
const numOrNull = (v: string | string[] | undefined) => {
  const s = Array.isArray(v) ? v[0] : v;
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
};

export function parseAnalyticsFilters(sp: SP): AnalyticsFilters {
  const basis = (Array.isArray(sp.basis) ? sp.basis[0] : sp.basis) as DateBasis | undefined;
  return {
    sector: list(sp, 'sector').filter((s): s is Sector => (SECTORS as readonly string[]).includes(s)),
    block: list(sp, 'block'),
    department: list(sp, 'department'),
    status: list(sp, 'status').filter((s): s is ProjectStatus => (PROJECT_STATUSES as readonly string[]).includes(s)),
    stage: list(sp, 'stage').filter((s) => (LIFECYCLE_STAGES as readonly string[]).includes(s) || s === 'Archive'),
    readiness: list(sp, 'readiness').filter((s) => (READINESS as readonly string[]).includes(s)),
    org: list(sp, 'org'),
    fy: list(sp, 'fy'),
    basis: basis && basis in DATE_BASIS_LABEL ? basis : 'created',
    budgetMin: numOrNull(sp.budgetMin),
    budgetMax: numOrNull(sp.budgetMax),
    q: (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.trim().slice(0, 100) ?? '',
  };
}

export function applyFilters(facts: ProjectFact[], f: AnalyticsFilters): ProjectFact[] {
  const q = f.q.toLowerCase();
  return facts.filter((p) => {
    if (f.sector.length && !f.sector.includes(p.sector)) return false;
    if (f.block.length && !f.block.includes(p.blockName)) return false;
    if (f.department.length && !f.department.includes(p.departmentId)) return false;
    if (f.status.length && !f.status.includes(p.status)) return false;
    if (f.stage.length && !f.stage.includes(p.stage)) return false;
    if (f.readiness.length && !f.readiness.includes(p.readiness)) return false;
    if (f.org.length && ![...p.funders, ...p.agencies].some((o) => f.org.includes(o.id))) return false;
    if (f.fy.length) {
      const d = factDate(p, f.basis);
      if (!d || !f.fy.includes(financialYear(d))) return false;
    }
    if (f.budgetMin !== null && p.estimatedBudget < f.budgetMin) return false;
    if (f.budgetMax !== null && p.estimatedBudget > f.budgetMax) return false;
    if (q && !`${p.title} ${p.referenceNumber} ${p.village ?? ''} ${p.panchayat ?? ''}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

/** Serializes filters back to query params (for links, exports and drill-down). */
export function filtersToParams(f: AnalyticsFilters): URLSearchParams {
  const p = new URLSearchParams();
  const set = (k: string, v: string[]) => v.length && p.set(k, v.join(','));
  set('sector', f.sector);
  set('block', f.block);
  set('department', f.department);
  set('status', f.status);
  set('stage', f.stage);
  set('readiness', f.readiness);
  set('org', f.org);
  set('fy', f.fy);
  if (f.basis !== 'created') p.set('basis', f.basis);
  if (f.budgetMin !== null) p.set('budgetMin', String(f.budgetMin));
  if (f.budgetMax !== null) p.set('budgetMax', String(f.budgetMax));
  if (f.q) p.set('q', f.q);
  return p;
}

/* ───────────────────────── Measures ───────────────────────── */

export const MEASURES = {
  count: {label: 'Projects', kind: 'number', definition: 'Number of project records matching the filters.'},
  estimatedBudget: {label: 'Estimated cost', kind: 'money', definition: 'Department estimate at proposal stage.'},
  approvedBudget: {label: 'Approved cost', kind: 'money', definition: 'Cost recorded with the competent-authority decision (approved projects only).'},
  csrCommitment: {label: 'CSR commitment', kind: 'money', definition: 'Latest commitment stated by each funder, added per project. A commitment is not a transfer.'},
  fundsReleased: {label: 'Funds released (reported)', kind: 'money', definition: 'Released funds as reported by partners in their latest report. The portal does not handle money.'},
  expenditureReported: {label: 'Expenditure reported', kind: 'money', definition: 'Expenditure submitted by the implementing agency in the latest report.'},
  expenditureVerified: {label: 'Expenditure verified', kind: 'money', definition: 'Expenditure checked by the district team against evidence.'},
  otherSchemeFunding: {label: 'Other scheme funding', kind: 'money', definition: 'Convergence funding from other schemes, kept separate from CSR.'},
  targetBeneficiaries: {label: 'Target beneficiaries', kind: 'number', definition: 'Sum of target beneficiaries stated in proposals (estimates; definitions vary by project).'},
  milestoneCompletion: {label: 'Milestone completion', kind: 'percent', definition: 'Completed milestones ÷ all milestones in the group.'},
  indicatorAchievement: {label: 'Indicator achievement', kind: 'percent', definition: 'Average of (latest accepted actual ÷ target, capped at 100%) across indicators with a target. Not a measure of causal impact.'},
} as const;
export type MeasureKey = keyof typeof MEASURES;
export const MEASURE_KEYS = Object.keys(MEASURES) as MeasureKey[];
const MONEY_KEYS = ['estimatedBudget', 'approvedBudget', 'csrCommitment', 'fundsReleased', 'expenditureReported', 'expenditureVerified', 'otherSchemeFunding'] as const;

export interface Aggregate {
  count: number;
  estimatedBudget: number;
  approvedBudget: number;
  csrCommitment: number;
  fundsReleased: number;
  expenditureReported: number;
  expenditureVerified: number;
  otherSchemeFunding: number;
  targetBeneficiaries: number;
  milestoneCompletion: number | null;
  indicatorAchievement: number | null;
  milestonesTotal: number;
  milestonesCompleted: number;
  milestonesDelayed: number;
  /** projects in the group that have at least one value for each money category */
  coverage: Record<(typeof MONEY_KEYS)[number], number>;
}

export function aggregate(rows: ProjectFact[]): Aggregate {
  const a: Aggregate = {
    count: rows.length,
    estimatedBudget: 0,
    approvedBudget: 0,
    csrCommitment: 0,
    fundsReleased: 0,
    expenditureReported: 0,
    expenditureVerified: 0,
    otherSchemeFunding: 0,
    targetBeneficiaries: 0,
    milestoneCompletion: null,
    indicatorAchievement: null,
    milestonesTotal: 0,
    milestonesCompleted: 0,
    milestonesDelayed: 0,
    coverage: {estimatedBudget: 0, approvedBudget: 0, csrCommitment: 0, fundsReleased: 0, expenditureReported: 0, expenditureVerified: 0, otherSchemeFunding: 0},
  };
  let indN = 0;
  let indSum = 0;
  for (const r of rows) {
    for (const k of MONEY_KEYS) {
      const v = r[k];
      if (v !== null && v !== undefined) {
        a[k] += v;
        a.coverage[k]++;
      }
    }
    a.targetBeneficiaries += r.targetBeneficiaries ?? 0;
    a.milestonesTotal += r.milestonesTotal;
    a.milestonesCompleted += r.milestonesCompleted;
    a.milestonesDelayed += r.milestonesDelayed;
    indN += r.indicatorsWithTarget;
    indSum += r.indicatorAchievementSum;
  }
  a.milestoneCompletion = a.milestonesTotal ? a.milestonesCompleted / a.milestonesTotal : null;
  a.indicatorAchievement = indN ? indSum / indN : null;
  return a;
}

export const measureValue = (a: Aggregate, m: MeasureKey): number | null => a[m] as number | null;

/* ───────────────────────── Dimensions & drill-down ───────────────────────── */

export type DimensionKey = 'block' | 'sector' | 'department' | 'organization' | 'status' | 'period';

export const DIMENSIONS: Record<DimensionKey, {label: string; levels: string[]}> = {
  block: {label: 'Geography', levels: ['Block', 'Panchayat', 'Village', 'Project']},
  sector: {label: 'Sector', levels: ['Sector', 'Subsector', 'Project']},
  department: {label: 'Department', levels: ['Department', 'Project']},
  organization: {label: 'Partner organization', levels: ['Organization', 'Project']},
  status: {label: 'Lifecycle', levels: ['Stage', 'Status', 'Project']},
  period: {label: 'Financial year', levels: ['Financial year', 'Quarter', 'Project']},
};

/** Key/label for each level of a dimension. Organization yields several keys (funders + agencies). */
function levelKeys(f: ProjectFact, dim: DimensionKey, level: number, basis: DateBasis): Array<{key: string; label: string}> {
  const projectKey = [{key: f.id, label: `${f.referenceNumber} · ${f.title}`}];
  switch (dim) {
    case 'block':
      if (level === 0) return [{key: f.blockName, label: f.blockName}];
      if (level === 1) return [{key: f.panchayat ?? 'Unspecified', label: f.panchayat ?? 'Panchayat not recorded'}];
      if (level === 2) return [{key: f.village ?? 'Unspecified', label: f.village ?? 'Village not recorded'}];
      return projectKey;
    case 'sector':
      if (level === 0) return [{key: f.sector, label: SECTOR_META[f.sector].label}];
      if (level === 1) return [{key: f.subsector ?? 'Unspecified', label: f.subsector ?? 'No subsector recorded'}];
      return projectKey;
    case 'department':
      if (level === 0) return [{key: f.departmentId, label: f.departmentName}];
      return projectKey;
    case 'organization': {
      if (level === 0) {
        const orgs = [...f.funders.map((o) => ({key: o.id, label: `${o.name} (funder)`})), ...f.agencies.map((o) => ({key: o.id, label: `${o.name} (agency)`}))];
        return orgs.length ? orgs : [{key: 'none', label: 'No formal partner yet'}];
      }
      return projectKey;
    }
    case 'status':
      if (level === 0) return [{key: f.stage, label: f.stage}];
      if (level === 1) return [{key: f.status, label: STATUS_META[f.status].label}];
      return projectKey;
    case 'period': {
      const d = factDate(f, basis);
      if (level === 0) return [{key: d ? financialYear(d) : 'none', label: d ? `FY ${financialYear(d)}` : 'Date not recorded'}];
      if (level === 1) return [{key: d ? fyQuarter(d) : 'none', label: d ? fyQuarter(d) : 'Date not recorded'}];
      return projectKey;
    }
  }
}

export interface GroupRow {
  key: string;
  label: string;
  agg: Aggregate;
  isLeaf: boolean; // a single project
  projectId?: string;
  projectSlug?: string;
}

export interface DrillResult {
  dim: DimensionKey;
  path: string[];
  pathLabels: string[];
  levelLabel: string;
  isProjectLevel: boolean;
  rows: GroupRow[];
  total: Aggregate;
  scoped: ProjectFact[]; // facts inside the current path
}

export function drill(facts: ProjectFact[], dim: DimensionKey, path: string[], basis: DateBasis): DrillResult {
  const levels = DIMENSIONS[dim].levels;
  const depth = Math.min(path.length, levels.length - 1);
  const cleanPath = path.slice(0, depth);
  // Narrow to the selected path.
  let scoped = facts;
  const pathLabels: string[] = [];
  cleanPath.forEach((k, level) => {
    scoped = scoped.filter((f) => levelKeys(f, dim, level, basis).some((x) => x.key === k));
    const sample = scoped.map((f) => levelKeys(f, dim, level, basis).find((x) => x.key === k)).find(Boolean);
    pathLabels.push(sample?.label ?? k);
  });
  const groups = new Map<string, {label: string; rows: ProjectFact[]}>();
  for (const f of scoped) {
    for (const {key, label} of levelKeys(f, dim, depth, basis)) {
      const g = groups.get(key) ?? {label, rows: []};
      g.rows.push(f);
      groups.set(key, g);
    }
  }
  const isProjectLevel = depth === levels.length - 1;
  const rows: GroupRow[] = [...groups.entries()].map(([key, g]) => ({
    key,
    label: g.label,
    agg: aggregate(g.rows),
    isLeaf: isProjectLevel,
    projectId: isProjectLevel ? g.rows[0]?.id : undefined,
    projectSlug: isProjectLevel ? g.rows[0]?.slug : undefined,
  }));
  return {dim, path: cleanPath, pathLabels, levelLabel: levels[depth], isProjectLevel, rows, total: aggregate(scoped), scoped};
}

/* ───────────────────────── Pivot & trend ───────────────────────── */

export type PivotColumn = 'stage' | 'sector';

export function pivot(rows: GroupRow[], scoped: ProjectFact[], dim: DimensionKey, depth: number, by: PivotColumn, measure: MeasureKey, basis: DateBasis) {
  const columns = by === 'stage' ? [...LIFECYCLE_STAGES, 'Archive'].filter((s) => scoped.some((f) => f.stage === s)) : SECTORS.filter((s) => scoped.some((f) => f.sector === s));
  const colLabel = (c: string) => (by === 'sector' ? SECTOR_META[c as Sector].label : c);
  const colOf = (f: ProjectFact) => (by === 'stage' ? f.stage : f.sector);
  const matrix = rows.map((r) => {
    const members = scoped.filter((f) => levelKeys(f, dim, depth, basis).some((x) => x.key === r.key));
    return {
      key: r.key,
      label: r.label,
      cells: columns.map((c) => measureValue(aggregate(members.filter((f) => colOf(f) === c)), measure)),
      total: measureValue(r.agg, measure),
    };
  });
  const columnTotals = columns.map((c) => measureValue(aggregate(scoped.filter((f) => colOf(f) === c)), measure));
  return {columns: columns.map((c) => ({key: c, label: colLabel(c)})), matrix, columnTotals, grandTotal: measureValue(aggregate(scoped), measure)};
}

export function trend(scoped: ProjectFact[], basis: DateBasis, measure: MeasureKey) {
  const buckets = new Map<string, ProjectFact[]>();
  for (const f of scoped) {
    const d = factDate(f, basis);
    if (!d) continue;
    const k = `${financialYear(d)} ${fyQuarter(d)}`;
    buckets.set(k, [...(buckets.get(k) ?? []), f]);
  }
  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([period, rows]) => ({period, value: measureValue(aggregate(rows), measure) ?? 0, count: rows.length}));
}

/** Distinct filter options present in the data (for filter bars). */
export function filterOptions(facts: ProjectFact[]) {
  const uniqBy = <T,>(arr: T[], key: (t: T) => string) => [...new Map(arr.map((x) => [key(x), x])).values()];
  return {
    sectors: SECTORS.map((s) => ({value: s, label: SECTOR_META[s].label, count: facts.filter((f) => f.sector === s).length})),
    blocks: uniqBy(facts, (f) => f.blockName)
      .map((f) => ({value: f.blockName, label: f.blockName, count: facts.filter((x) => x.blockName === f.blockName).length}))
      .sort((a, b) => a.label.localeCompare(b.label)),
    departments: uniqBy(facts, (f) => f.departmentId)
      .map((f) => ({value: f.departmentId, label: f.departmentName, count: facts.filter((x) => x.departmentId === f.departmentId).length}))
      .sort((a, b) => a.label.localeCompare(b.label)),
    statuses: PROJECT_STATUSES.filter((s) => facts.some((f) => f.status === s)).map((s) => ({value: s, label: STATUS_META[s].label, count: facts.filter((f) => f.status === s).length})),
    stages: [...LIFECYCLE_STAGES].map((s) => ({value: s, label: s, count: facts.filter((f) => f.stage === s).length})),
    readiness: READINESS.map((r) => ({value: r, label: r, count: facts.filter((f) => f.readiness === r).length})),
    orgs: uniqBy(
      facts.flatMap((f) => [...f.funders, ...f.agencies]),
      (o) => o.id,
    ).map((o) => ({value: o.id, label: o.name, count: facts.filter((f) => [...f.funders, ...f.agencies].some((x) => x.id === o.id)).length})),
    fys: [...new Set(facts.flatMap((f) => [f.createdAt, f.approvedAt, f.publishedAt].filter((d): d is string => Boolean(d)).map(financialYear)))].sort().map((y) => ({value: y, label: `FY ${y}`, count: 0})),
  };
}
