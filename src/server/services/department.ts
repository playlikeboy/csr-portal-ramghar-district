import 'server-only';
import {and, asc, count, desc, eq, gte, ilike, inArray, isNull, lte, lt, ne, or, sql, type SQL} from 'drizzle-orm';
import {getDb, schema} from '../db';
import type {ProjectStatus, Sector} from '../db/schema';
import {PROJECT_STATUSES, SECTORS, READINESS} from '../db/schema';
import type {Actor} from '../authz';
import {ForbiddenError} from '../rbac';
import {bucketForStatus} from '../sanction-stage';
import {STATUS_META} from '../workflow';
import {todayIST} from '@/lib/format';
import {NO_MONEY, addMoney, loadFinance, projectMoney} from './project-money';

/** Department users only ever see their own department. */
export function deptIdOf(actor: Actor): string {
  if (!actor.departmentId) throw new ForbiddenError('Your account is not linked to a department. Contact the District CSR Cell.');
  return actor.departmentId;
}

/**
 * Department query scope. Department submitters and reviewers must belong to a department.
 * A district nodal officer with no linked department can work across every department.
 */
export function deptScopeOf(actor: Actor): string | null {
  if (actor.departmentId) return actor.departmentId;
  if (actor.role === 'DISTRICT_CSR_NODAL_OFFICER') return null;
  throw new ForbiddenError('Your account is not linked to a department. Contact the District CSR Cell.');
}

function inDepartment(departmentId: string | null): SQL | undefined {
  return departmentId ? eq(schema.project.departmentId, departmentId) : undefined;
}

function canAccessDepartment(scope: string | null, projectDepartmentId: string) {
  return !scope || scope === projectDepartmentId;
}

export async function getDepartment(id: string) {
  const [d] = await getDb().select().from(schema.department).where(eq(schema.department.id, id));
  return d ?? null;
}

/** `keepId` also lists that department when it is closed, so an older project keeps its value in the form. */
export async function listActiveDepartments(keepId?: string) {
  return getDb()
    .select({id: schema.department.id, name: schema.department.name})
    .from(schema.department)
    .where(keepId ? or(eq(schema.department.active, true), eq(schema.department.id, keepId)) : eq(schema.department.active, true))
    .orderBy(asc(schema.department.name));
}

export async function listBlocks() {
  return getDb()
    .select({id: schema.administrativeUnit.id, name: schema.administrativeUnit.name, nameHi: schema.administrativeUnit.nameHi})
    .from(schema.administrativeUnit)
    .where(eq(schema.administrativeUnit.unitType, 'BLOCK'))
    .orderBy(asc(schema.administrativeUnit.name));
}

/* ───────────── Filters ───────────── */

export const STAGE_TABS = {
  all: {label: 'All', statuses: [] as ProjectStatus[]},
  drafts: {label: 'Drafts & returned', statuses: ['DRAFT', 'CHANGES_REQUESTED'] as ProjectStatus[]},
  review: {label: 'In review', statuses: ['SUBMITTED', 'UNDER_REVIEW', 'RECOMMENDED'] as ProjectStatus[]},
  listed: {label: 'Approved & listed', statuses: ['APPROVED_FOR_LISTING', 'PUBLISHED', 'INTEREST_RECEIVED', 'PARTNERSHIP_IN_PROGRESS', 'PARTNERSHIP_FORMALIZED'] as ProjectStatus[]},
  implementation: {label: 'Implementation', statuses: ['IMPLEMENTATION', 'DELAYED'] as ProjectStatus[]},
  closed: {label: 'Completed & closed', statuses: ['COMPLETED', 'CLOSED', 'REJECTED', 'ARCHIVED'] as ProjectStatus[]},
} as const;
export type StageTab = keyof typeof STAGE_TABS;

export interface DeptProjectFilters {
  q: string;
  tab: StageTab;
  status: ProjectStatus[];
  sector: Sector[];
  block: string[];
  readiness: string[];
  budgetMin: number | null;
  budgetMax: number | null;
  sort: 'updated' | 'budget_desc' | 'budget_asc' | 'title' | 'reference';
  page: number;
  pageSize: number;
}

const many = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? v.split(',') : []).map((x) => x.trim()).filter(Boolean);
const num = (v: string | string[] | undefined) => {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isFinite(n) && n >= 0 && v !== undefined && v !== '' ? n : null;
};

export function parseDeptFilters(sp: Record<string, string | string[] | undefined>): DeptProjectFilters {
  const tabRaw = String(sp.tab ?? 'all');
  const sortRaw = String(sp.sort ?? 'updated');
  return {
    q: String(sp.q ?? '').slice(0, 100),
    tab: (tabRaw in STAGE_TABS ? tabRaw : 'all') as StageTab,
    status: many(sp.status).filter((s): s is ProjectStatus => (PROJECT_STATUSES as readonly string[]).includes(s)),
    sector: many(sp.sector).filter((s): s is Sector => (SECTORS as readonly string[]).includes(s)),
    block: many(sp.block).filter((b) => /^[0-9a-f-]{36}$/i.test(b)),
    readiness: many(sp.readiness).filter((r) => (READINESS as readonly string[]).includes(r)),
    budgetMin: num(sp.budgetMin),
    budgetMax: num(sp.budgetMax),
    sort: (['updated', 'budget_desc', 'budget_asc', 'title', 'reference'].includes(sortRaw) ? sortRaw : 'updated') as DeptProjectFilters['sort'],
    page: Math.max(1, Math.floor(num(sp.page) ?? 1)),
    pageSize: Math.min(50, Math.max(5, Math.floor(num(sp.pageSize) ?? 10))),
  };
}

function filterConds(departmentId: string | null, f: DeptProjectFilters, opts: {ignoreTab?: boolean} = {}): SQL[] {
  const p = schema.project;
  const conds: SQL[] = [isNull(p.deletedAt)];
  if (departmentId) conds.unshift(eq(p.departmentId, departmentId));
  if (f.q) {
    const like = `%${f.q.replace(/[%_]/g, '')}%`;
    conds.push(or(ilike(p.title, like), ilike(p.referenceNumber, like), ilike(p.village, like), ilike(p.panchayat, like))!);
  }
  if (!opts.ignoreTab && f.tab !== 'all') conds.push(inArray(p.status, STAGE_TABS[f.tab].statuses));
  if (f.status.length) conds.push(inArray(p.status, f.status));
  if (f.sector.length) conds.push(inArray(p.sector, f.sector));
  if (f.block.length) conds.push(inArray(p.blockId, f.block));
  if (f.readiness.length) conds.push(inArray(p.readinessStatus, f.readiness as (typeof READINESS)[number][]));
  if (f.budgetMin !== null) conds.push(gte(p.estimatedBudget, String(f.budgetMin)));
  if (f.budgetMax !== null) conds.push(lte(p.estimatedBudget, String(f.budgetMax)));
  return conds;
}

export async function listDeptProjects(actor: Actor, f: DeptProjectFilters) {
  const departmentId = deptScopeOf(actor);
  const db = getDb();
  const p = schema.project;
  const where = and(...filterConds(departmentId, f));
  const order =
    f.sort === 'budget_desc' ? [desc(p.estimatedBudget)] : f.sort === 'budget_asc' ? [asc(p.estimatedBudget)] : f.sort === 'title' ? [asc(p.title)] : f.sort === 'reference' ? [asc(p.referenceNumber)] : [desc(p.updatedAt)];
  const [rows, [total], tabCounts] = await Promise.all([
    db
      .select({
        id: p.id,
        referenceNumber: p.referenceNumber,
        title: p.title,
        sector: p.sector,
        status: p.status,
        readinessStatus: p.readinessStatus,
        estimatedBudget: p.estimatedBudget,
        targetBeneficiaries: p.targetBeneficiaries,
        village: p.village,
        blockName: schema.administrativeUnit.name,
        updatedAt: p.updatedAt,
        isDemo: p.isDemo,
        reviewerUserId: p.reviewerUserId,
      })
      .from(p)
      .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, p.blockId))
      .where(where)
      .orderBy(...order)
      .limit(f.pageSize)
      .offset((f.page - 1) * f.pageSize),
    db.select({n: count()}).from(p).where(where),
    db
      .select({status: p.status, n: count()})
      .from(p)
      .where(and(...filterConds(departmentId, f, {ignoreTab: true})))
      .groupBy(p.status),
  ]);
  const byStatus = Object.fromEntries(tabCounts.map((r) => [r.status, r.n])) as Partial<Record<ProjectStatus, number>>;
  const tabs = Object.fromEntries(
    (Object.keys(STAGE_TABS) as StageTab[]).map((k) => [
      k,
      k === 'all' ? tabCounts.reduce((a, r) => a + r.n, 0) : STAGE_TABS[k].statuses.reduce((a, s) => a + (byStatus[s] ?? 0), 0),
    ]),
  ) as Record<StageTab, number>;
  return {rows, total: total?.n ?? 0, tabs};
}

/* ───────────── Dashboard ───────────── */

/** What was sanctioned and released for these departments' projects, and how many people they reach. */
async function deptMoney(departmentId: string | null) {
  const p = schema.project;
  const rows = await getDb()
    .select({id: p.id, status: p.status, approvedBudget: p.approvedBudget, estimatedBudget: p.estimatedBudget, targetBeneficiaries: p.targetBeneficiaries})
    .from(p)
    .where(and(inDepartment(departmentId), isNull(p.deletedAt)));
  const sanctioned = rows.filter((r) => bucketForStatus(r.status) !== null);
  const finance = await loadFinance(sanctioned.map((r) => r.id));
  return {
    ...sanctioned.map((r) => projectMoney(r, finance.get(r.id))).reduce(addMoney, NO_MONEY),
    projects: sanctioned.length,
    beneficiaries: sanctioned.reduce((sum, r) => sum + (r.targetBeneficiaries ?? 0), 0),
  };
}

export async function deptDashboard(actor: Actor) {
  const departmentId = deptScopeOf(actor);
  const db = getDb();
  const p = schema.project;
  const today = todayIST();
  const deptCond = inDepartment(departmentId);
  const [byStatus, budgetBySector, returned, reviewQueue, overdue, recent, [inImpl], money] = await Promise.all([
    db.select({status: p.status, n: count(), budget: sql<string>`coalesce(sum(${p.estimatedBudget}),0)`}).from(p).where(and(deptCond, isNull(p.deletedAt))).groupBy(p.status),
    db
      .select({sector: p.sector, n: count(), budget: sql<string>`coalesce(sum(${p.estimatedBudget}),0)`})
      .from(p)
      .where(and(deptCond, isNull(p.deletedAt), ne(p.status, 'ARCHIVED')))
      .groupBy(p.sector),
    db
      .select({id: p.id, title: p.title, referenceNumber: p.referenceNumber, updatedAt: p.updatedAt, isDemo: p.isDemo})
      .from(p)
      .where(and(deptCond, eq(p.status, 'CHANGES_REQUESTED'), isNull(p.deletedAt)))
      .orderBy(desc(p.updatedAt))
      .limit(8),
    db
      .select({id: p.id, title: p.title, referenceNumber: p.referenceNumber, status: p.status, reviewerUserId: p.reviewerUserId, updatedAt: p.updatedAt})
      .from(p)
      .where(and(deptCond, inArray(p.status, ['SUBMITTED', 'UNDER_REVIEW']), isNull(p.deletedAt)))
      .orderBy(asc(p.updatedAt))
      .limit(8),
    db
      .select({id: schema.milestone.id, title: schema.milestone.title, dueDate: schema.milestone.dueDate, status: schema.milestone.status, projectId: p.id, projectTitle: p.title, referenceNumber: p.referenceNumber})
      .from(schema.milestone)
      .innerJoin(p, eq(p.id, schema.milestone.projectId))
      .where(and(deptCond, isNull(p.deletedAt), lt(schema.milestone.dueDate, today), ne(schema.milestone.status, 'COMPLETED')))
      .orderBy(asc(schema.milestone.dueDate))
      .limit(8),
    db
      .select({
        id: schema.projectStatusHistory.id,
        projectId: p.id,
        title: p.title,
        referenceNumber: p.referenceNumber,
        toStatus: schema.projectStatusHistory.toStatus,
        reason: schema.projectStatusHistory.reason,
        reference: schema.projectStatusHistory.reference,
        createdAt: schema.projectStatusHistory.createdAt,
        actorName: schema.user.name,
      })
      .from(schema.projectStatusHistory)
      .innerJoin(p, eq(p.id, schema.projectStatusHistory.projectId))
      .leftJoin(schema.user, eq(schema.user.id, schema.projectStatusHistory.actorUserId))
      .where(and(deptCond, isNull(p.deletedAt), inArray(schema.projectStatusHistory.toStatus, ['CHANGES_REQUESTED', 'RECOMMENDED', 'APPROVED_FOR_LISTING', 'REJECTED', 'PUBLISHED', 'PARTNERSHIP_FORMALIZED', 'COMPLETED'])))
      .orderBy(desc(schema.projectStatusHistory.createdAt))
      .limit(10),
    db
      .select({n: count()})
      .from(p)
      .where(and(deptCond, isNull(p.deletedAt), inArray(p.status, ['IMPLEMENTATION', 'DELAYED']))),
    deptMoney(departmentId),
  ]);
  const s = Object.fromEntries(byStatus.map((r) => [r.status, r.n])) as Partial<Record<ProjectStatus, number>>;
  const sum = (keys: ProjectStatus[]) => keys.reduce((a, k) => a + (s[k] ?? 0), 0);
  const kpis = {
    drafts: sum(['DRAFT']),
    submitted: sum(['SUBMITTED']),
    underReview: sum(['UNDER_REVIEW', 'RECOMMENDED']),
    changesRequested: sum(['CHANGES_REQUESTED']),
    approvedListed: sum(['APPROVED_FOR_LISTING', 'PUBLISHED', 'INTEREST_RECEIVED', 'PARTNERSHIP_IN_PROGRESS', 'PARTNERSHIP_FORMALIZED']),
    implementation: inImpl?.n ?? 0,
    delayed: sum(['DELAYED']),
    completed: sum(['COMPLETED', 'CLOSED']),
    total: byStatus.reduce((a, r) => a + r.n, 0),
    pipelineBudget: byStatus.filter((r) => r.status !== 'ARCHIVED' && r.status !== 'REJECTED').reduce((a, r) => a + Number(r.budget), 0),
  };
  const stageFunnel = (['Proposal', 'Verification', 'Approval', 'Listing', 'Partnership', 'Implementation', 'Impact'] as const).map((stage) => ({
    stage,
    n: byStatus.filter((r) => STATUS_META[r.status].stage === stage).reduce((a, r) => a + r.n, 0),
  }));
  return {kpis, money, byStatus, budgetBySector, returned, reviewQueue, overdue, recent, stageFunnel};
}

/* ───────────── Detail ───────────── */

export async function getDeptProjectDetail(actor: Actor, id: string) {
  const departmentId = deptScopeOf(actor);
  const db = getDb();
  const [row] = await db
    .select({project: schema.project, blockName: schema.administrativeUnit.name, departmentName: schema.department.name})
    .from(schema.project)
    .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, schema.project.blockId))
    .innerJoin(schema.department, eq(schema.department.id, schema.project.departmentId))
    .where(and(eq(schema.project.id, id), isNull(schema.project.deletedAt)));
  if (!row || !canAccessDepartment(departmentId, row.project.departmentId)) return null;
  const [history, reviews, reviewer, owner] = await Promise.all([
    db
      .select({
        id: schema.projectStatusHistory.id,
        fromStatus: schema.projectStatusHistory.fromStatus,
        toStatus: schema.projectStatusHistory.toStatus,
        reason: schema.projectStatusHistory.reason,
        reference: schema.projectStatusHistory.reference,
        createdAt: schema.projectStatusHistory.createdAt,
        actorName: schema.user.name,
        actorRole: schema.projectStatusHistory.actorRole,
      })
      .from(schema.projectStatusHistory)
      .leftJoin(schema.user, eq(schema.user.id, schema.projectStatusHistory.actorUserId))
      .where(eq(schema.projectStatusHistory.projectId, id))
      .orderBy(desc(schema.projectStatusHistory.createdAt)),
    db
      .select({
        id: schema.projectReview.id,
        reviewLevel: schema.projectReview.reviewLevel,
        decision: schema.projectReview.decision,
        comments: schema.projectReview.comments,
        isInternal: schema.projectReview.isInternal,
        decisionReference: schema.projectReview.decisionReference,
        decidedAt: schema.projectReview.decidedAt,
        reviewerName: schema.user.name,
        reviewerDesignation: schema.user.designation,
      })
      .from(schema.projectReview)
      .leftJoin(schema.user, eq(schema.user.id, schema.projectReview.reviewerUserId))
      .where(eq(schema.projectReview.projectId, id))
      .orderBy(desc(schema.projectReview.decidedAt)),
    row.project.reviewerUserId ? db.select({name: schema.user.name}).from(schema.user).where(eq(schema.user.id, row.project.reviewerUserId)) : Promise.resolve([]),
    row.project.ownerUserId ? db.select({name: schema.user.name}).from(schema.user).where(eq(schema.user.id, row.project.ownerUserId)) : Promise.resolve([]),
  ]);
  const latestReturn = reviews.find((r) => r.decision === 'RETURN') ?? null;
  return {...row, history, reviews, latestReturn, reviewerName: reviewer[0]?.name ?? null, ownerName: owner[0]?.name ?? null};
}

/* ───────────── Review queue ───────────── */

export async function deptReviewQueue(actor: Actor) {
  const departmentId = deptScopeOf(actor);
  const p = schema.project;
  const rows = await getDb()
    .select({
      id: p.id,
      title: p.title,
      referenceNumber: p.referenceNumber,
      status: p.status,
      sector: p.sector,
      estimatedBudget: p.estimatedBudget,
      reviewerUserId: p.reviewerUserId,
      updatedAt: p.updatedAt,
      blockName: schema.administrativeUnit.name,
      isDemo: p.isDemo,
    })
    .from(p)
    .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, p.blockId))
    .where(and(inDepartment(departmentId), inArray(p.status, ['SUBMITTED', 'UNDER_REVIEW']), isNull(p.deletedAt)))
    .orderBy(asc(p.updatedAt));
  // Assigned-to-me first, then oldest waiting first.
  return rows.sort((a, b) => Number(b.reviewerUserId === actor.id) - Number(a.reviewerUserId === actor.id));
}

/* ───────────── Monitoring ───────────── */

export async function deptMonitoring(actor: Actor) {
  const departmentId = deptScopeOf(actor);
  const db = getDb();
  const p = schema.project;
  const projects = await db
    .select({id: p.id, title: p.title, referenceNumber: p.referenceNumber, status: p.status, expectedCompletionDate: p.expectedCompletionDate, isDemo: p.isDemo, blockName: schema.administrativeUnit.name})
    .from(p)
    .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, p.blockId))
    .where(and(inDepartment(departmentId), inArray(p.status, ['PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION', 'DELAYED', 'COMPLETED']), isNull(p.deletedAt)))
    .orderBy(asc(p.title));
  const ids = projects.map((x) => x.id);
  if (ids.length === 0) return {projects: [], milestones: [], updates: []};
  const [milestones, updates] = await Promise.all([
    db.select().from(schema.milestone).where(inArray(schema.milestone.projectId, ids)).orderBy(asc(schema.milestone.dueDate)),
    db
      .select({
        id: schema.progressUpdate.id,
        projectId: schema.progressUpdate.projectId,
        periodStart: schema.progressUpdate.periodStart,
        periodEnd: schema.progressUpdate.periodEnd,
        narrative: schema.progressUpdate.narrative,
        physicalProgressValue: schema.progressUpdate.physicalProgressValue,
        physicalProgressUnit: schema.progressUpdate.physicalProgressUnit,
        status: schema.progressUpdate.status,
        createdAt: schema.progressUpdate.createdAt,
        orgName: schema.organization.displayName,
      })
      .from(schema.progressUpdate)
      .leftJoin(schema.organization, eq(schema.organization.id, schema.progressUpdate.organizationId))
      .where(inArray(schema.progressUpdate.projectId, ids))
      .orderBy(desc(schema.progressUpdate.createdAt))
      .limit(30),
  ]);
  return {projects, milestones, updates};
}

/* ───────────── Profile / reports ───────────── */

export async function deptProfile(actor: Actor) {
  const departmentId = deptScopeOf(actor);
  const db = getDb();
  if (!departmentId) {
    const [self] = await db
      .select({id: schema.user.id, name: schema.user.name, email: schema.user.email, role: schema.user.role, designation: schema.user.designation, isActive: schema.user.isActive, lastLoginAt: schema.user.lastLoginAt})
      .from(schema.user)
      .where(eq(schema.user.id, actor.id));
    return {dept: null, users: self ? [self] : []};
  }
  const [dept, users] = await Promise.all([
    getDepartment(departmentId),
    db
      .select({id: schema.user.id, name: schema.user.name, email: schema.user.email, role: schema.user.role, designation: schema.user.designation, isActive: schema.user.isActive, lastLoginAt: schema.user.lastLoginAt})
      .from(schema.user)
      .where(eq(schema.user.departmentId, departmentId))
      .orderBy(asc(schema.user.name)),
  ]);
  return {dept, users};
}

export async function deptPortfolio(actor: Actor) {
  const departmentId = deptScopeOf(actor);
  const db = getDb();
  const p = schema.project;
  const deptCond = inDepartment(departmentId);
  const [byBlock, bySector, byStatus, money] = await Promise.all([
    db
      .select({block: schema.administrativeUnit.name, n: count(), budget: sql<string>`coalesce(sum(${p.estimatedBudget}),0)`})
      .from(p)
      .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, p.blockId))
      .where(and(deptCond, isNull(p.deletedAt), ne(p.status, 'ARCHIVED')))
      .groupBy(schema.administrativeUnit.name)
      .orderBy(asc(schema.administrativeUnit.name)),
    db
      .select({sector: p.sector, n: count(), budget: sql<string>`coalesce(sum(${p.estimatedBudget}),0)`})
      .from(p)
      .where(and(deptCond, isNull(p.deletedAt), ne(p.status, 'ARCHIVED')))
      .groupBy(p.sector),
    db
      .select({status: p.status, n: count(), budget: sql<string>`coalesce(sum(${p.estimatedBudget}),0)`})
      .from(p)
      .where(and(deptCond, isNull(p.deletedAt)))
      .groupBy(p.status),
    deptMoney(departmentId),
  ]);
  return {byBlock, bySector, byStatus, money};
}

/** Editable project for the wizard (own department, DRAFT / CHANGES_REQUESTED only). */
export async function getEditableProject(actor: Actor, id: string) {
  const departmentId = deptScopeOf(actor);
  const [row] = await getDb()
    .select()
    .from(schema.project)
    .where(and(eq(schema.project.id, id), isNull(schema.project.deletedAt)));
  if (!row || !canAccessDepartment(departmentId, row.departmentId)) return null;
  return row;
}

/** Fields a proposal must have before submission (mirrored in the wizard's checklist). */
export function proposalGaps(p: typeof schema.project.$inferSelect): string[] {
  const gaps: string[] = [];
  if (!p.objectives) gaps.push('Objectives');
  if (!p.proposedIntervention) gaps.push('Proposed intervention');
  if (!p.targetBeneficiaries) gaps.push('Target beneficiaries');
  if (!p.beneficiaryMethodology) gaps.push('Beneficiary estimation method');
  if (!p.durationMonths) gaps.push('Expected duration');
  if (!p.operationMaintenancePlan) gaps.push('Operation & maintenance plan');
  return gaps;
}
