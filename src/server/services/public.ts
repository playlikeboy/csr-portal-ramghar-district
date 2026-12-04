import 'server-only';
import {and, eq, inArray, isNull, desc, asc} from 'drizzle-orm';
import {getDb, schema} from '../db';
import type {ProjectStatus, Sector} from '../db/schema';
import {SECTORS, READINESS} from '../db/schema';
import {PUBLIC_STATUSES} from '../workflow';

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

export interface PublicFilters {
  q?: string;
  sector: Sector[];
  block: string[]; // block names
  panchayat: string[];
  dept: string[]; // department ids
  status: ProjectStatus[];
  readiness: string[];
  org: string[]; // organization ids (partners)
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
    dept: arr(sp.dept).filter((s) => /^[0-9a-f-]{36}$/i.test(s)),
    status: arr(sp.status).filter((s): s is ProjectStatus => (PUBLIC_STATUSES as readonly string[]).includes(s)),
    readiness: arr(sp.readiness).filter((s) => (READINESS as readonly string[]).includes(s)),
    org: arr(sp.org).filter((s) => /^[0-9a-f-]{36}$/i.test(s)),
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
  isDemo: boolean;
  /** Display coordinates. For sensitive sites this is the block centroid. */
  lat: number | null;
  lng: number | null;
  isApproxLocation: boolean;
  partnerOrgIds: string[];
}

/** All publicly visible projects (lightweight columns). */
export async function getPublicProjectRows(): Promise<PublicProjectRow[]> {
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
      isDemo: schema.project.isDemo,
      latitude: schema.project.latitude,
      longitude: schema.project.longitude,
      isLocationSensitive: schema.project.isLocationSensitive,
    })
    .from(schema.project)
    .innerJoin(schema.department, eq(schema.department.id, schema.project.departmentId))
    .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, schema.project.blockId))
    .where(and(inArray(schema.project.status, [...PUBLIC_STATUSES]), isNull(schema.project.deletedAt)));

  const parties = rows.length
    ? await db
        .select({projectId: schema.partnership.projectId, organizationId: schema.partnershipParty.organizationId})
        .from(schema.partnership)
        .innerJoin(schema.partnershipParty, eq(schema.partnershipParty.partnershipId, schema.partnership.id))
        .where(
          and(
            inArray(
              schema.partnership.projectId,
              rows.map((r) => r.id),
            ),
            inArray(schema.partnership.status, ['ACTIVE', 'COMPLETED']),
          ),
        )
    : [];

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
      isDemo: r.isDemo,
      lat: sensitive ? r.blockLat : r.latitude,
      lng: sensitive ? r.blockLng : r.longitude,
      isApproxLocation: sensitive,
      partnerOrgIds: parties.filter((p) => p.projectId === r.id).map((p) => p.organizationId),
    };
  });
}

type FacetKey = 'sector' | 'block' | 'panchayat' | 'dept' | 'status' | 'readiness' | 'org';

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
  if (f.budgetMin !== undefined && p.estimatedBudget < f.budgetMin) return false;
  if (f.budgetMax !== undefined && p.estimatedBudget > f.budgetMax) return false;
  if (f.benMin !== undefined && (p.targetBeneficiaries ?? 0) < f.benMin) return false;
  if (f.benMax !== undefined && (p.targetBeneficiaries ?? 0) > f.benMax) return false;
  if (f.from && (!p.publishedAt || p.publishedAt.slice(0, 10) < f.from)) return false;
  if (f.to && (!p.publishedAt || p.publishedAt.slice(0, 10) > f.to)) return false;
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
        return (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '');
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

  const blocks = await getBlocks();
  const depts = [...new Map(all.map((p) => [p.departmentId, p.departmentName])).entries()];
  // Panchayat facet narrows to selected blocks (drill-down district → block → panchayat).
  const panchayats = [
    ...new Map(all.filter((p) => p.panchayat && (!f.block.length || f.block.includes(p.blockName))).map((p) => [p.panchayat!, p.blockName])).entries(),
  ].sort((a, b) => a[0].localeCompare(b[0]));

  const facets = {
    sector: SECTORS.map((s) => ({value: s, label: s, count: sectorCounts.get(s) ?? 0})),
    block: blocks.map((b) => ({value: b.name, label: b.name, secondary: b.nameHi ?? undefined, count: blockCounts.get(b.name) ?? 0})),
    panchayat: panchayats.map(([name, block]) => ({value: name, label: name, secondary: block, count: panchayatCounts.get(name) ?? 0})),
    dept: depts.map(([id, name]) => ({value: id, label: name, count: deptCounts.get(id) ?? 0})).sort((a, b) => a.label.localeCompare(b.label)),
    status: PUBLIC_STATUSES.map((s) => ({value: s, label: s, count: statusCounts.get(s) ?? 0})),
    readiness: READINESS.map((r) => ({value: r, label: r, count: readinessCounts.get(r) ?? 0})),
    org: orgs.map((o) => ({value: o.id, label: o.name, count: orgCounts.get(o.id) ?? 0})).filter((o) => o.count > 0 || f.org.includes(o.value)),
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
  return getDb()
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
    .orderBy(asc(schema.administrativeUnit.name));
}

export async function getVerifiedPartnerOrgs() {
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
}

/** Full public detail for one project, or null if not public. */
export async function getPublicProjectBySlug(slug: string) {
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
    const p = new URLSearchParams();
    if (f.sector.length) p.set('sector', f.sector.join(','));
    if (f.dept.length) p.set('dept', f.dept.join(','));
    if (f.status.length) p.set('status', f.status.join(','));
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

  return {
    level,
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
