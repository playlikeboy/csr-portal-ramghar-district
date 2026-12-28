import 'server-only';
/**
 * Read models for the corporate and implementing-agency workspaces.
 *
 * Organization isolation: every function takes the Actor and scopes to actor.organizationId.
 * Projects are visible only when publicly listed (PUBLIC_STATUSES) or when the organization is a
 * party to a partnership on that project.
 *
 * Discovery loads the (district-scale, a few hundred rows at most) public project set once and filters,
 * scores and counts facets in memory, so facet counts always match the active filters.
 */
import {and, asc, desc, eq, inArray, isNull, ne, or} from 'drizzle-orm';
import {getDb, schema} from '../db';
import type {Actor} from '../authz';
import type {ProjectStatus, Sector} from '../db/schema';
import {ForbiddenError} from '../rbac';
import {PUBLIC_STATUSES, isPubliclyVisible} from '../workflow';
import {listProjectDocuments} from './documents';
import {todayIST} from '@/lib/format';

export type Organization = typeof schema.organization.$inferSelect;

export async function getOwnOrganization(actor: Actor): Promise<Organization> {
  if (!actor.organizationId) throw new ForbiddenError('Your account is not linked to an organization yet. Contact the District CSR Cell.');
  const [org] = await getDb()
    .select()
    .from(schema.organization)
    .where(and(eq(schema.organization.id, actor.organizationId), isNull(schema.organization.deletedAt)));
  if (!org) throw new ForbiddenError('Your organization record was not found.');
  return org;
}

/** Project IDs where the organization is a partnership party (funder or implementing agency). */
export async function partnerProjectIds(organizationId: string): Promise<string[]> {
  const rows = await getDb()
    .selectDistinct({projectId: schema.partnership.projectId})
    .from(schema.partnership)
    .innerJoin(schema.partnershipParty, eq(schema.partnershipParty.partnershipId, schema.partnership.id))
    .where(and(eq(schema.partnershipParty.organizationId, organizationId), ne(schema.partnership.status, 'TERMINATED')));
  return rows.map((r) => r.projectId);
}

/* ───────────────────────── Discovery ───────────────────────── */

export type DiscoverySort = 'match' | 'newest' | 'budget_asc' | 'budget_desc' | 'beneficiaries' | 'cost_per_beneficiary';
export interface DiscoveryFilters {
  q: string;
  sectors: Sector[];
  blocks: string[]; // block names
  readiness: string[];
  statuses: ProjectStatus[];
  budgetMin: number | null;
  budgetMax: number | null;
  beneficiariesMin: number | null;
  matchesOnly: boolean;
  savedOnly: boolean;
  openOnly: boolean; // only projects still seeking partners
  sort: DiscoverySort;
  page: number;
  pageSize: number;
}

const OPEN_FOR_PARTNERSHIP: ProjectStatus[] = ['PUBLISHED', 'INTEREST_RECEIVED'];
const list = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? v.split(',') : []).map((x) => x.trim()).filter(Boolean);
const numOrNull = (v: string | string[] | undefined) => {
  const s = Array.isArray(v) ? v[0] : v;
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

export function parseDiscoveryFilters(sp: Record<string, string | string[] | undefined>): DiscoveryFilters {
  const one = (k: string) => (Array.isArray(sp[k]) ? (sp[k] as string[])[0] : (sp[k] as string | undefined)) ?? '';
  const sort = one('sort') as DiscoverySort;
  return {
    q: one('q').slice(0, 100),
    sectors: list(sp.sector).filter((s): s is Sector => (schema.SECTORS as readonly string[]).includes(s)),
    blocks: list(sp.block).slice(0, 10),
    readiness: list(sp.readiness).filter((r) => (schema.READINESS as readonly string[]).includes(r)),
    statuses: list(sp.status).filter((s): s is ProjectStatus => PUBLIC_STATUSES.includes(s as ProjectStatus)),
    budgetMin: numOrNull(sp.budgetMin),
    budgetMax: numOrNull(sp.budgetMax),
    beneficiariesMin: numOrNull(sp.beneficiariesMin),
    matchesOnly: one('matches') === '1',
    savedOnly: one('saved') === '1',
    openOnly: one('open') === '1',
    sort: ['match', 'newest', 'budget_asc', 'budget_desc', 'beneficiaries', 'cost_per_beneficiary'].includes(sort) ? sort : 'match',
    page: Math.max(1, Math.floor(numOrNull(sp.page) ?? 1)),
    pageSize: 12,
  };
}

export interface MatchBreakdown {
  score: number; // 0–100
  reasons: string[];
}

/** Transparent match score: sector fit 40, block preference 25, readiness 20, budget fit 15. */
export function matchScore(
  org: Pick<Organization, 'sectorsOfInterest' | 'blockPreferences'>,
  p: {sector: Sector; blockName: string; readinessStatus: string; estimatedBudget: string},
  typicalTicket?: number | null,
): MatchBreakdown {
  const reasons: string[] = [];
  let score = 0;
  if (org.sectorsOfInterest.includes(p.sector)) {
    score += 40;
    reasons.push('Matches your sectors of interest');
  }
  if (org.blockPreferences.includes(p.blockName)) {
    score += 25;
    reasons.push(`In your preferred block (${p.blockName})`);
  } else if (org.blockPreferences.length === 0) {
    score += 10;
  }
  const readinessPts: Record<string, number> = {SITE_READY: 20, DPR_READY: 16, DPR_IN_PREPARATION: 8, REVIEW_NEEDED: 4, CONCEPT: 2};
  score += readinessPts[p.readinessStatus] ?? 0;
  if (p.readinessStatus === 'SITE_READY' || p.readinessStatus === 'DPR_READY') reasons.push('Implementation-ready (DPR / site ready)');
  const budget = Number(p.estimatedBudget);
  if (typicalTicket && typicalTicket > 0) {
    const ratio = budget / typicalTicket;
    if (ratio <= 1.25) {
      score += 15;
      reasons.push('Within your typical contribution size');
    } else if (ratio <= 2.5) score += 7;
  } else if (budget <= 3_000_000) {
    score += 10;
  } else score += 5;
  return {score: Math.min(100, score), reasons};
}

export interface DiscoveryRow {
  id: string;
  slug: string;
  referenceNumber: string;
  title: string;
  sector: Sector;
  status: ProjectStatus;
  readinessStatus: string;
  blockName: string;
  village: string | null;
  departmentName: string;
  estimatedBudget: string;
  approvedBudget: string | null;
  targetBeneficiaries: number | null;
  needStatement: string;
  publishedAt: string | null;
  isDemo: boolean;
  match: MatchBreakdown;
  isBookmarked: boolean;
  ownInterestStatus: string | null;
}

export interface Facet {
  value: string;
  count: number;
}

async function loadPublicProjects() {
  return getDb()
    .select({
      id: schema.project.id,
      slug: schema.project.slug,
      referenceNumber: schema.project.referenceNumber,
      title: schema.project.title,
      sector: schema.project.sector,
      status: schema.project.status,
      readinessStatus: schema.project.readinessStatus,
      blockName: schema.administrativeUnit.name,
      village: schema.project.village,
      departmentName: schema.department.name,
      estimatedBudget: schema.project.estimatedBudget,
      approvedBudget: schema.project.approvedBudget,
      targetBeneficiaries: schema.project.targetBeneficiaries,
      needStatement: schema.project.needStatement,
      publishedAt: schema.project.publishedAt,
      isDemo: schema.project.isDemo,
    })
    .from(schema.project)
    .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, schema.project.blockId))
    .innerJoin(schema.department, eq(schema.department.id, schema.project.departmentId))
    .where(and(inArray(schema.project.status, [...PUBLIC_STATUSES]), isNull(schema.project.deletedAt)));
}

/** Average indicative amount the org has put in past interests — used as "typical ticket size". */
async function typicalTicket(organizationId: string): Promise<number | null> {
  const rows = await getDb()
    .select({amount: schema.partnerInterest.indicativeAmount})
    .from(schema.partnerInterest)
    .where(eq(schema.partnerInterest.organizationId, organizationId));
  const vals = rows.map((r) => Number(r.amount)).filter((n) => n > 0);
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}

export async function discoverProjects(actor: Actor, f: DiscoveryFilters) {
  const org = await getOwnOrganization(actor);
  const db = getDb();
  const [all, bookmarks, interests, ticket] = await Promise.all([
    loadPublicProjects(),
    db.select({projectId: schema.projectBookmark.projectId}).from(schema.projectBookmark).where(eq(schema.projectBookmark.userId, actor.id)),
    db
      .select({projectId: schema.partnerInterest.projectId, status: schema.partnerInterest.status})
      .from(schema.partnerInterest)
      .where(eq(schema.partnerInterest.organizationId, org.id)),
    typicalTicket(org.id),
  ]);
  const saved = new Set(bookmarks.map((b) => b.projectId));
  const interestBy = new Map(interests.map((i) => [i.projectId, i.status]));

  const rows: DiscoveryRow[] = all.map((p) => ({
    ...p,
    publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
    match: matchScore(org, p, ticket),
    isBookmarked: saved.has(p.id),
    ownInterestStatus: interestBy.get(p.id) ?? null,
  }));

  const q = f.q.toLowerCase();
  const base = (r: DiscoveryRow, skip?: 'sector' | 'block' | 'readiness' | 'status') => {
    if (q && !`${r.title} ${r.needStatement} ${r.referenceNumber} ${r.village ?? ''} ${r.departmentName}`.toLowerCase().includes(q)) return false;
    if (skip !== 'sector' && f.sectors.length && !f.sectors.includes(r.sector)) return false;
    if (skip !== 'block' && f.blocks.length && !f.blocks.includes(r.blockName)) return false;
    if (skip !== 'readiness' && f.readiness.length && !f.readiness.includes(r.readinessStatus)) return false;
    if (skip !== 'status' && f.statuses.length && !f.statuses.includes(r.status)) return false;
    const budget = Number(r.estimatedBudget);
    if (f.budgetMin !== null && budget < f.budgetMin) return false;
    if (f.budgetMax !== null && budget > f.budgetMax) return false;
    if (f.beneficiariesMin !== null && (r.targetBeneficiaries ?? 0) < f.beneficiariesMin) return false;
    if (f.matchesOnly && r.match.score < 50) return false;
    if (f.savedOnly && !r.isBookmarked) return false;
    if (f.openOnly && !OPEN_FOR_PARTNERSHIP.includes(r.status)) return false;
    return true;
  };
  const facet = (key: 'sector' | 'block' | 'readiness' | 'status', pick: (r: DiscoveryRow) => string): Facet[] => {
    const m = new Map<string, number>();
    for (const r of rows) if (base(r, key)) m.set(pick(r), (m.get(pick(r)) ?? 0) + 1);
    return [...m.entries()].map(([value, count]) => ({value, count})).sort((a, b) => b.count - a.count);
  };

  const filtered = rows.filter((r) => base(r));
  const cpb = (r: DiscoveryRow) => (r.targetBeneficiaries ? Number(r.estimatedBudget) / r.targetBeneficiaries : Number.POSITIVE_INFINITY);
  const sorters: Record<DiscoverySort, (a: DiscoveryRow, b: DiscoveryRow) => number> = {
    match: (a, b) => b.match.score - a.match.score || Number(a.estimatedBudget) - Number(b.estimatedBudget),
    newest: (a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''),
    budget_asc: (a, b) => Number(a.estimatedBudget) - Number(b.estimatedBudget),
    budget_desc: (a, b) => Number(b.estimatedBudget) - Number(a.estimatedBudget),
    beneficiaries: (a, b) => (b.targetBeneficiaries ?? 0) - (a.targetBeneficiaries ?? 0),
    cost_per_beneficiary: (a, b) => cpb(a) - cpb(b),
  };
  filtered.sort(sorters[f.sort]);
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / f.pageSize));
  const page = Math.min(f.page, totalPages);
  const totalBudget = filtered.reduce((s, r) => s + Number(r.estimatedBudget), 0);
  const totalBeneficiaries = filtered.reduce((s, r) => s + (r.targetBeneficiaries ?? 0), 0);

  return {
    org,
    rows: filtered.slice((page - 1) * f.pageSize, page * f.pageSize),
    total,
    totalAll: rows.length,
    page,
    totalPages,
    totals: {estimatedBudget: totalBudget, beneficiaries: totalBeneficiaries},
    facets: {
      sector: facet('sector', (r) => r.sector),
      block: facet('block', (r) => r.blockName),
      readiness: facet('readiness', (r) => r.readinessStatus),
      status: facet('status', (r) => r.status),
    },
  };
}

/* ───────────────────────── Project detail (partner view) ───────────────────────── */

export async function getPartnerProject(actor: Actor, projectId: string) {
  const org = await getOwnOrganization(actor);
  const db = getDb();
  const [p] = await db
    .select({
      project: schema.project,
      blockName: schema.administrativeUnit.name,
      departmentName: schema.department.name,
    })
    .from(schema.project)
    .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, schema.project.blockId))
    .innerJoin(schema.department, eq(schema.department.id, schema.project.departmentId))
    .where(and(or(eq(schema.project.id, projectId), eq(schema.project.slug, projectId)), isNull(schema.project.deletedAt)));
  if (!p) return null;
  const partnerIds = await partnerProjectIds(org.id);
  const isPartner = partnerIds.includes(p.project.id);
  if (!isPubliclyVisible(p.project.status) && !isPartner) return null;

  const [milestones, documents, ownInterests, bookmark, indicators] = await Promise.all([
    db.select().from(schema.milestone).where(eq(schema.milestone.projectId, p.project.id)).orderBy(asc(schema.milestone.sortOrder), asc(schema.milestone.dueDate)),
    listProjectDocuments(actor, p.project.id),
    db
      .select()
      .from(schema.partnerInterest)
      .where(and(eq(schema.partnerInterest.projectId, p.project.id), eq(schema.partnerInterest.organizationId, org.id)))
      .orderBy(desc(schema.partnerInterest.createdAt)),
    db
      .select({projectId: schema.projectBookmark.projectId})
      .from(schema.projectBookmark)
      .where(and(eq(schema.projectBookmark.userId, actor.id), eq(schema.projectBookmark.projectId, p.project.id))),
    isPartner ? db.select().from(schema.impactIndicator).where(eq(schema.impactIndicator.projectId, p.project.id)) : Promise.resolve([]),
  ]);
  const ticket = await typicalTicket(org.id);
  // Sensitive sites never expose coordinates to partners either.
  const project = p.project.isLocationSensitive ? {...p.project, latitude: null, longitude: null} : p.project;
  return {
    org,
    project,
    blockName: p.blockName,
    departmentName: p.departmentName,
    isPartner,
    milestones,
    documents,
    ownInterests,
    isBookmarked: bookmark.length > 0,
    indicators,
    match: matchScore(org, {...p.project, blockName: p.blockName}, ticket),
  };
}

/* ───────────────────────── Interests & partnerships ───────────────────────── */

export async function listOwnInterests(actor: Actor) {
  const org = await getOwnOrganization(actor);
  const db = getDb();
  const rows = await db
    .select({
      interest: schema.partnerInterest,
      projectTitle: schema.project.title,
      projectSlug: schema.project.slug,
      projectId: schema.project.id,
      projectRef: schema.project.referenceNumber,
      projectStatus: schema.project.status,
      sector: schema.project.sector,
      officerName: schema.user.name,
    })
    .from(schema.partnerInterest)
    .innerJoin(schema.project, eq(schema.project.id, schema.partnerInterest.projectId))
    .leftJoin(schema.user, eq(schema.user.id, schema.partnerInterest.assignedUserId))
    .where(eq(schema.partnerInterest.organizationId, org.id))
    .orderBy(desc(schema.partnerInterest.createdAt));
  const ids = rows.map((r) => r.interest.id);
  const activities = ids.length
    ? await db
        .select({activity: schema.interestActivity, actorName: schema.user.name})
        .from(schema.interestActivity)
        .leftJoin(schema.user, eq(schema.user.id, schema.interestActivity.actorUserId))
        .where(inArray(schema.interestActivity.interestId, ids))
        .orderBy(desc(schema.interestActivity.occurredOn), desc(schema.interestActivity.createdAt))
    : [];
  const contacts = await db
    .select({id: schema.user.id, name: schema.user.name})
    .from(schema.user)
    .where(inArray(schema.user.id, [...new Set(rows.map((r) => r.interest.contactUserId))].concat(['00000000-0000-0000-0000-000000000000'])));
  return rows.map((r) => ({
    ...r,
    contactName: contacts.find((c) => c.id === r.interest.contactUserId)?.name ?? '—',
    activities: activities.filter((a) => a.activity.interestId === r.interest.id),
  }));
}

export async function listOwnPartnerships(actor: Actor) {
  const org = await getOwnOrganization(actor);
  const db = getDb();
  const mine = await db
    .select({partnershipId: schema.partnershipParty.partnershipId, partyRole: schema.partnershipParty.partyRole})
    .from(schema.partnershipParty)
    .where(eq(schema.partnershipParty.organizationId, org.id));
  if (mine.length === 0) return [];
  const ids = mine.map((m) => m.partnershipId);
  const [rows, parties] = await Promise.all([
    db
      .select({
        partnership: schema.partnership,
        projectTitle: schema.project.title,
        projectId: schema.project.id,
        projectRef: schema.project.referenceNumber,
        projectStatus: schema.project.status,
        sector: schema.project.sector,
        blockName: schema.administrativeUnit.name,
      })
      .from(schema.partnership)
      .innerJoin(schema.project, eq(schema.project.id, schema.partnership.projectId))
      .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, schema.project.blockId))
      .where(inArray(schema.partnership.id, ids))
      .orderBy(desc(schema.partnership.effectiveDate)),
    db
      .select({
        partnershipId: schema.partnershipParty.partnershipId,
        partyRole: schema.partnershipParty.partyRole,
        name: schema.organization.displayName,
        legalName: schema.organization.legalName,
      })
      .from(schema.partnershipParty)
      .innerJoin(schema.organization, eq(schema.organization.id, schema.partnershipParty.organizationId))
      .where(inArray(schema.partnershipParty.partnershipId, ids)),
  ]);
  return rows.map((r) => ({
    ...r,
    myRole: mine.find((m) => m.partnershipId === r.partnership.id)?.partyRole ?? '',
    parties: parties.filter((p) => p.partnershipId === r.partnership.id).map((p) => ({role: p.partyRole, name: p.name ?? p.legalName})),
  }));
}

/* ───────────────────────── Monitoring (projects where org is a party) ───────────────────────── */

export async function partnerMonitoring(actor: Actor) {
  const org = await getOwnOrganization(actor);
  const ids = await partnerProjectIds(org.id);
  if (ids.length === 0) return {org, projects: []};
  const db = getDb();
  const [projects, milestones, updates, financials, indicators] = await Promise.all([
    db
      .select({
        id: schema.project.id,
        title: schema.project.title,
        slug: schema.project.slug,
        referenceNumber: schema.project.referenceNumber,
        status: schema.project.status,
        sector: schema.project.sector,
        blockName: schema.administrativeUnit.name,
        estimatedBudget: schema.project.estimatedBudget,
        approvedBudget: schema.project.approvedBudget,
        startDate: schema.project.startDate,
        expectedCompletionDate: schema.project.expectedCompletionDate,
        isDemo: schema.project.isDemo,
      })
      .from(schema.project)
      .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, schema.project.blockId))
      .where(inArray(schema.project.id, ids)),
    db.select().from(schema.milestone).where(inArray(schema.milestone.projectId, ids)).orderBy(asc(schema.milestone.sortOrder), asc(schema.milestone.dueDate)),
    db
      .select()
      .from(schema.progressUpdate)
      .where(inArray(schema.progressUpdate.projectId, ids))
      .orderBy(desc(schema.progressUpdate.periodEnd)),
    db.select().from(schema.financialReport).where(inArray(schema.financialReport.projectId, ids)).orderBy(desc(schema.financialReport.periodEnd)),
    db.select().from(schema.impactIndicator).where(inArray(schema.impactIndicator.projectId, ids)),
  ]);
  const indIds = indicators.map((i) => i.id);
  const observations = indIds.length
    ? await db.select().from(schema.impactObservation).where(inArray(schema.impactObservation.indicatorId, indIds)).orderBy(desc(schema.impactObservation.periodEnd))
    : [];
  const sumCat = (rows: typeof financials, k: 'csrCommitment' | 'fundsReleased' | 'expenditureReported' | 'expenditureVerified' | 'otherSchemeFunding') =>
    rows.reduce((s, r) => s + Number(r[k] ?? 0), 0);
  return {
    org,
    projects: projects.map((p) => {
      const ms = milestones.filter((m) => m.projectId === p.id);
      const fin = financials.filter((f) => f.projectId === p.id);
      const ind = indicators.filter((i) => i.projectId === p.id);
      return {
        ...p,
        milestones: ms,
        progress: ms.length ? Math.round(ms.reduce((s, m) => s + m.progressPercent, 0) / ms.length) : 0,
        // Partners see accepted updates from others, and all of their own submissions.
        updates: updates.filter((u) => u.projectId === p.id && (u.status === 'ACCEPTED' || u.organizationId === org.id)),
        financials: fin,
        // Latest report per category is reported cumulatively; show the latest report's values (not a sum across reports).
        latestFinancial: fin[0] ?? null,
        financialTotals: {
          csrCommitment: sumCat(fin.slice(0, 1), 'csrCommitment'),
          fundsReleased: sumCat(fin.slice(0, 1), 'fundsReleased'),
          expenditureReported: sumCat(fin.slice(0, 1), 'expenditureReported'),
          expenditureVerified: sumCat(fin.slice(0, 1), 'expenditureVerified'),
          otherSchemeFunding: sumCat(fin.slice(0, 1), 'otherSchemeFunding'),
        },
        indicators: ind.map((i) => ({...i, observations: observations.filter((o) => o.indicatorId === i.id)})),
      };
    }),
  };
}

export async function listBookmarked(actor: Actor) {
  await getOwnOrganization(actor);
  const rows = await getDb()
    .select({projectId: schema.projectBookmark.projectId, savedAt: schema.projectBookmark.createdAt})
    .from(schema.projectBookmark)
    .where(eq(schema.projectBookmark.userId, actor.id));
  return rows;
}

export async function listOrgMembers(actor: Actor) {
  const org = await getOwnOrganization(actor);
  return getDb()
    .select({
      id: schema.organizationMember.id,
      userId: schema.user.id,
      name: schema.user.name,
      email: schema.user.email,
      designation: schema.user.designation,
      memberRole: schema.organizationMember.memberRole,
      isAuthorizedContact: schema.organizationMember.isAuthorizedContact,
      isActive: schema.user.isActive,
      lastLoginAt: schema.user.lastLoginAt,
    })
    .from(schema.organizationMember)
    .innerJoin(schema.user, eq(schema.user.id, schema.organizationMember.userId))
    .where(eq(schema.organizationMember.organizationId, org.id))
    .orderBy(asc(schema.user.name));
}

/* ───────────────────────── Agency workload ───────────────────────── */

export async function agencyOverview(actor: Actor) {
  const mon = await partnerMonitoring(actor);
  const today = todayIST();
  const soon = new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10);
  const milestonesDue = mon.projects
    .flatMap((p) => p.milestones.map((m) => ({...m, projectTitle: p.title, projectId: p.id})))
    .filter((m) => m.status !== 'COMPLETED' && m.dueDate <= soon)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const returned = mon.projects
    .flatMap((p) => p.updates.map((u) => ({...u, projectTitle: p.title})))
    .filter((u) => u.organizationId === mon.org.id && (u.status === 'RETURNED' || u.status === 'FLAGGED'));
  const returnedFinancials = mon.projects
    .flatMap((p) => p.financials.map((f) => ({...f, projectTitle: p.title})))
    .filter((f) => f.organizationId === mon.org.id && f.status === 'RETURNED');
  return {...mon, milestonesDue, overdue: milestonesDue.filter((m) => m.dueDate < today), returned, returnedFinancials};
}
