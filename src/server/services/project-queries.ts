import 'server-only';
/**
 * Shared, deeply filterable project query.
 * Used by admin, department, corporate, agency and public pages. Visibility is enforced here
 * from the actor's role — never from the caller's filters.
 *
 * URL contract (all optional, multi-values comma-separated):
 *   q, sector, block, panchayat, village, department, status, readiness, org,
 *   budgetMin, budgetMax, benMin, benMax, from, to (created date, YYYY-MM-DD), demo (only|exclude),
 *   sort, page, pageSize
 */
import {and, asc, count, desc, eq, gte, ilike, inArray, isNull, lte, or, sql, type SQL} from 'drizzle-orm';
import {getDb, schema} from '../db';
import {PROJECT_STATUSES, READINESS, SECTORS, type ProjectStatus, type Sector} from '../db/schema';
import type {Actor} from '../authz';
import {can} from '../rbac';
import {projectIsFrozen} from './freeze';
import {isProjectOf} from './organization-projects';
import {PUBLIC_STATUSES} from '../workflow';

export const PROJECT_SORTS = {
  updated: 'Recently updated',
  newest: 'Newest first',
  oldest: 'Oldest first',
  budget_desc: 'Budget: high to low',
  budget_asc: 'Budget: low to high',
  beneficiaries_desc: 'Beneficiaries: most first',
  title: 'Title A–Z',
} as const;
export type ProjectSort = keyof typeof PROJECT_SORTS;

export interface ProjectFilters {
  q?: string;
  sector?: Sector[];
  block?: string[]; // block names
  panchayat?: string[];
  village?: string[];
  department?: string[]; // department ids
  status?: ProjectStatus[];
  readiness?: string[];
  org?: string; // organization id (interest or partnership party)
  budgetMin?: number;
  budgetMax?: number;
  benMin?: number;
  benMax?: number;
  from?: string;
  to?: string;
  demo?: 'only' | 'exclude';
  sort: ProjectSort;
  page: number;
  pageSize: number;
}

export type SearchParamsInput = Record<string, string | string[] | undefined> | URLSearchParams;

function getParam(sp: SearchParamsInput, key: string): string | undefined {
  if (sp instanceof URLSearchParams) return sp.get(key) ?? undefined;
  const v = sp[key];
  return Array.isArray(v) ? v.join(',') : v;
}
const list = (v?: string) =>
  v
    ? v
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean)
        .slice(0, 50)
    : undefined;
const numOrUndef = (v?: string) => {
  if (v === undefined || v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};
const dateOrUndef = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);
const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

/** Parse and sanitise filters from URL search params. Unknown values are dropped. */
export function parseProjectFilters(sp: SearchParamsInput, defaults?: Partial<ProjectFilters>): ProjectFilters {
  const sort = getParam(sp, 'sort');
  const page = Math.max(1, Math.floor(numOrUndef(getParam(sp, 'page')) ?? 1));
  const pageSize = Math.min(100, Math.max(5, Math.floor(numOrUndef(getParam(sp, 'pageSize')) ?? defaults?.pageSize ?? 20)));
  const demo = getParam(sp, 'demo');
  const org = getParam(sp, 'org');
  const f: ProjectFilters = {
    q: getParam(sp, 'q')?.trim().slice(0, 120) || undefined,
    sector: list(getParam(sp, 'sector'))?.filter((x): x is Sector => (SECTORS as readonly string[]).includes(x)),
    block: list(getParam(sp, 'block')),
    panchayat: list(getParam(sp, 'panchayat')),
    village: list(getParam(sp, 'village')),
    department: list(getParam(sp, 'department'))?.filter(isUuid),
    status: list(getParam(sp, 'status'))?.filter((x): x is ProjectStatus => (PROJECT_STATUSES as readonly string[]).includes(x)),
    readiness: list(getParam(sp, 'readiness'))?.filter((x) => (READINESS as readonly string[]).includes(x)),
    org: org && isUuid(org) ? org : undefined,
    budgetMin: numOrUndef(getParam(sp, 'budgetMin')),
    budgetMax: numOrUndef(getParam(sp, 'budgetMax')),
    benMin: numOrUndef(getParam(sp, 'benMin')),
    benMax: numOrUndef(getParam(sp, 'benMax')),
    from: dateOrUndef(getParam(sp, 'from')),
    to: dateOrUndef(getParam(sp, 'to')),
    demo: demo === 'only' || demo === 'exclude' ? demo : undefined,
    sort: sort && sort in PROJECT_SORTS ? (sort as ProjectSort) : (defaults?.sort ?? 'updated'),
    page,
    pageSize,
  };
  for (const k of Object.keys(f) as Array<keyof ProjectFilters>) {
    const v = f[k];
    if (Array.isArray(v) && v.length === 0) delete f[k];
  }
  if (defaults) {
    for (const [k, v] of Object.entries(defaults) as Array<[keyof ProjectFilters, unknown]>) {
      if (f[k] === undefined && v !== undefined) (f as unknown as Record<string, unknown>)[k] = v;
    }
  }
  return f;
}

/** Serialise filters back to a query string, applying overrides (use `undefined` to remove a key). Resets page unless given. */
export function filtersToQuery(f: Partial<ProjectFilters>, overrides: Partial<Record<keyof ProjectFilters, unknown>> = {}): string {
  const merged: Record<string, unknown> = {...f, page: undefined, ...overrides};
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(merged)) {
    if (v === undefined || v === null || v === '') continue;
    if (k === 'sort' && v === 'updated') continue;
    if (k === 'page' && v === 1) continue;
    if (k === 'pageSize' && v === 20) continue;
    if (Array.isArray(v)) {
      if (v.length) p.set(k, v.join(','));
    } else p.set(k, String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : '';
}

/** Visibility scope from the actor (never from the request). */
export function projectScope(actor: Actor | null): SQL | undefined {
  const base = isNull(schema.project.deletedAt);
  if (actor && can(actor.role, 'project.view_internal')) return base;
  if (actor && can(actor.role, 'project.view_department') && actor.departmentId) {
    return and(base, or(eq(schema.project.departmentId, actor.departmentId), inArray(schema.project.status, [...PUBLIC_STATUSES])));
  }
  return and(base, inArray(schema.project.status, [...PUBLIC_STATUSES]));
}

type FacetKey = 'sector' | 'block' | 'department' | 'status' | 'readiness' | 'panchayat';

function conditions(f: ProjectFilters, omit?: FacetKey): SQL[] {
  const p = schema.project;
  const c: SQL[] = [];
  if (f.q) {
    const like = `%${f.q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
    c.push(or(ilike(p.title, like), ilike(p.referenceNumber, like), ilike(p.needStatement, like), ilike(p.village, like), ilike(p.panchayat, like))!);
  }
  if (f.sector?.length && omit !== 'sector') c.push(inArray(p.sector, f.sector));
  if (f.block?.length && omit !== 'block') c.push(inArray(schema.administrativeUnit.name, f.block));
  if (f.panchayat?.length && omit !== 'panchayat') c.push(inArray(p.panchayat, f.panchayat));
  if (f.village?.length) c.push(inArray(p.village, f.village));
  if (f.department?.length && omit !== 'department') c.push(inArray(p.departmentId, f.department));
  if (f.status?.length && omit !== 'status') c.push(inArray(p.status, f.status));
  if (f.readiness?.length && omit !== 'readiness') c.push(inArray(p.readinessStatus, f.readiness as (typeof READINESS)[number][]));
  if (f.budgetMin !== undefined) c.push(gte(p.estimatedBudget, String(f.budgetMin)));
  if (f.budgetMax !== undefined) c.push(lte(p.estimatedBudget, String(f.budgetMax)));
  if (f.benMin !== undefined) c.push(gte(p.targetBeneficiaries, f.benMin));
  if (f.benMax !== undefined) c.push(lte(p.targetBeneficiaries, f.benMax));
  if (f.from) c.push(gte(p.createdAt, new Date(`${f.from}T00:00:00`)));
  if (f.to) c.push(lte(p.createdAt, new Date(`${f.to}T23:59:59`)));
  if (f.demo === 'only') c.push(eq(p.isDemo, true));
  if (f.demo === 'exclude') c.push(eq(p.isDemo, false));
  if (f.org) {
    c.push(
      or(
        sql`exists (select 1 from ${schema.partnerInterest} pi where pi.project_id = ${p.id} and pi.organization_id = ${f.org})`,
        sql`exists (select 1 from ${schema.partnership} ps join ${schema.partnershipParty} pp on pp.partnership_id = ps.id where ps.project_id = ${p.id} and pp.organization_id = ${f.org})`,
        isProjectOf(f.org),
      )!,
    );
  }
  return c;
}

function orderBy(sort: ProjectSort) {
  const p = schema.project;
  switch (sort) {
    case 'newest':
      return [desc(p.createdAt)];
    case 'oldest':
      return [asc(p.createdAt)];
    case 'budget_desc':
      return [desc(p.estimatedBudget)];
    case 'budget_asc':
      return [asc(p.estimatedBudget)];
    case 'beneficiaries_desc':
      return [sql`${p.targetBeneficiaries} desc nulls last`];
    case 'title':
      return [asc(p.title)];
    default:
      return [desc(p.updatedAt)];
  }
}

export const projectListColumns = {
  id: schema.project.id,
  referenceNumber: schema.project.referenceNumber,
  slug: schema.project.slug,
  title: schema.project.title,
  sector: schema.project.sector,
  status: schema.project.status,
  readinessStatus: schema.project.readinessStatus,
  departmentId: schema.project.departmentId,
  departmentName: schema.department.name,
  departmentShortName: schema.department.shortName,
  blockId: schema.project.blockId,
  blockName: schema.administrativeUnit.name,
  panchayat: schema.project.panchayat,
  village: schema.project.village,
  estimatedBudget: schema.project.estimatedBudget,
  approvedBudget: schema.project.approvedBudget,
  targetBeneficiaries: schema.project.targetBeneficiaries,
  latitude: schema.project.latitude,
  longitude: schema.project.longitude,
  isLocationSensitive: schema.project.isLocationSensitive,
  isDemo: schema.project.isDemo,
  createdAt: schema.project.createdAt,
  updatedAt: schema.project.updatedAt,
  publishedAt: schema.project.publishedAt,
  isFrozen: projectIsFrozen,
};

export type ProjectListRow = {
  id: string;
  referenceNumber: string;
  slug: string;
  title: string;
  sector: Sector;
  status: ProjectStatus;
  readinessStatus: string;
  departmentId: string;
  departmentName: string;
  departmentShortName: string | null;
  blockId: string;
  blockName: string;
  panchayat: string | null;
  village: string | null;
  estimatedBudget: string;
  approvedBudget: string | null;
  targetBeneficiaries: number | null;
  latitude: number | null;
  longitude: number | null;
  isLocationSensitive: boolean;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
  publishedAt: Date | null;
  isFrozen: boolean;
};

export interface FacetValue {
  value: string;
  label: string;
  count: number;
}

export interface ProjectListResult {
  rows: ProjectListRow[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
  totals: {estimatedBudget: number; approvedBudget: number; beneficiaries: number};
  facets: Record<FacetKey, FacetValue[]>;
}

function baseFrom() {
  return getDb()
    .select(projectListColumns)
    .from(schema.project)
    .innerJoin(schema.department, eq(schema.department.id, schema.project.departmentId))
    .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, schema.project.blockId));
}

async function facet(scope: SQL | undefined, f: ProjectFilters, key: FacetKey): Promise<FacetValue[]> {
  const db = getDb();
  const p = schema.project;
  const where = and(scope, ...conditions(f, key));
  const col =
    key === 'sector'
      ? p.sector
      : key === 'block'
        ? schema.administrativeUnit.name
        : key === 'department'
          ? p.departmentId
          : key === 'status'
            ? p.status
            : key === 'readiness'
              ? p.readinessStatus
              : p.panchayat;
  const rows = await db
    .select({value: col, label: key === 'department' ? schema.department.name : col, count: count()})
    .from(p)
    .innerJoin(schema.department, eq(schema.department.id, p.departmentId))
    .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, p.blockId))
    .where(where)
    .groupBy(col, ...(key === 'department' ? [schema.department.name] : []))
    .orderBy(desc(count()));
  return rows.filter((r) => r.value !== null).map((r) => ({value: String(r.value), label: String(r.label), count: Number(r.count)}));
}

/** Filtered, paginated, scope-enforced project list with facet counts and totals. */
export async function listProjects(actor: Actor | null, f: ProjectFilters, opts: {withFacets?: boolean; scope?: SQL} = {}): Promise<ProjectListResult> {
  const scope = opts.scope ? and(projectScope(actor), opts.scope) : projectScope(actor);
  const where = and(scope, ...conditions(f));
  const db = getDb();
  const [rows, [agg], facets] = await Promise.all([
    baseFrom()
      .where(where)
      .orderBy(...orderBy(f.sort))
      .limit(f.pageSize)
      .offset((f.page - 1) * f.pageSize),
    db
      .select({
        n: count(),
        est: sql<string>`coalesce(sum(${schema.project.estimatedBudget}),0)`,
        appr: sql<string>`coalesce(sum(${schema.project.approvedBudget}),0)`,
        ben: sql<string>`coalesce(sum(${schema.project.targetBeneficiaries}),0)`,
      })
      .from(schema.project)
      .innerJoin(schema.department, eq(schema.department.id, schema.project.departmentId))
      .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, schema.project.blockId))
      .where(where),
    opts.withFacets === false
      ? Promise.resolve(null)
      : Promise.all((['sector', 'block', 'department', 'status', 'readiness', 'panchayat'] as FacetKey[]).map((k) => facet(scope, f, k))),
  ]);
  const total = Number(agg?.n ?? 0);
  const keys: FacetKey[] = ['sector', 'block', 'department', 'status', 'readiness', 'panchayat'];
  const facetMap = Object.fromEntries(keys.map((k, i) => [k, facets ? facets[i] : []])) as Record<FacetKey, FacetValue[]>;
  return {
    rows: rows as ProjectListRow[],
    total,
    page: f.page,
    pageSize: f.pageSize,
    pageCount: Math.max(1, Math.ceil(total / f.pageSize)),
    totals: {estimatedBudget: Number(agg?.est ?? 0), approvedBudget: Number(agg?.appr ?? 0), beneficiaries: Number(agg?.ben ?? 0)},
    facets: facetMap,
  };
}

/** All matching rows (no pagination) — for exports and maps. Capped for safety. */
export async function listAllProjects(actor: Actor | null, f: ProjectFilters, opts: {scope?: SQL; limit?: number} = {}): Promise<ProjectListRow[]> {
  const scope = opts.scope ? and(projectScope(actor), opts.scope) : projectScope(actor);
  const rows = await baseFrom()
    .where(and(scope, ...conditions(f)))
    .orderBy(...orderBy(f.sort))
    .limit(opts.limit ?? 5000);
  return rows as ProjectListRow[];
}

/** Human-readable chips for active filters, each with the href that removes it. */
export function activeFilterChips(
  f: ProjectFilters,
  basePath: string,
  labels: {department?: Record<string, string>; sector?: Record<string, string>; status?: Record<string, string>; readiness?: Record<string, string>} = {},
): Array<{key: string; label: string; removeHref: string}> {
  const chips: Array<{key: string; label: string; removeHref: string}> = [];
  const multi = (key: 'sector' | 'block' | 'panchayat' | 'village' | 'department' | 'status' | 'readiness', name: string, map?: Record<string, string>) => {
    for (const v of (f[key] as string[] | undefined) ?? []) {
      const rest = ((f[key] as string[]) ?? []).filter((x) => x !== v);
      chips.push({key: `${key}:${v}`, label: `${name}: ${map?.[v] ?? v}`, removeHref: `${basePath}${filtersToQuery(f, {[key]: rest.length ? rest : undefined})}`});
    }
  };
  if (f.q) chips.push({key: 'q', label: `Search: “${f.q}”`, removeHref: `${basePath}${filtersToQuery(f, {q: undefined})}`});
  multi('sector', 'Sector', labels.sector);
  multi('block', 'Block');
  multi('panchayat', 'Panchayat');
  multi('village', 'Village');
  multi('department', 'Department', labels.department);
  multi('status', 'Status', labels.status);
  multi('readiness', 'Readiness', labels.readiness);
  const fmt = (n: number) => `₹${n.toLocaleString('en-IN')}`;
  if (f.budgetMin !== undefined) chips.push({key: 'budgetMin', label: `Budget ≥ ${fmt(f.budgetMin)}`, removeHref: `${basePath}${filtersToQuery(f, {budgetMin: undefined})}`});
  if (f.budgetMax !== undefined) chips.push({key: 'budgetMax', label: `Budget ≤ ${fmt(f.budgetMax)}`, removeHref: `${basePath}${filtersToQuery(f, {budgetMax: undefined})}`});
  if (f.benMin !== undefined) chips.push({key: 'benMin', label: `Beneficiaries ≥ ${f.benMin.toLocaleString('en-IN')}`, removeHref: `${basePath}${filtersToQuery(f, {benMin: undefined})}`});
  if (f.benMax !== undefined) chips.push({key: 'benMax', label: `Beneficiaries ≤ ${f.benMax.toLocaleString('en-IN')}`, removeHref: `${basePath}${filtersToQuery(f, {benMax: undefined})}`});
  if (f.from) chips.push({key: 'from', label: `Created from ${f.from}`, removeHref: `${basePath}${filtersToQuery(f, {from: undefined})}`});
  if (f.to) chips.push({key: 'to', label: `Created to ${f.to}`, removeHref: `${basePath}${filtersToQuery(f, {to: undefined})}`});
  if (f.org) chips.push({key: 'org', label: 'Organization filter', removeHref: `${basePath}${filtersToQuery(f, {org: undefined})}`});
  if (f.demo) chips.push({key: 'demo', label: f.demo === 'only' ? 'Demo records only' : 'Excluding demo records', removeHref: `${basePath}${filtersToQuery(f, {demo: undefined})}`});
  return chips;
}
