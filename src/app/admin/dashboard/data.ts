import 'server-only';
import {and, asc, count, desc, eq, gte, isNull, lt, lte, ne, notInArray, sql, type SQL} from 'drizzle-orm';
import {getDb, schema} from '@/server/db';
import type {ProjectStatus, Sector} from '@/server/db/schema';
import {todayIST} from '@/lib/format';

export interface DashboardRange {
  from?: string;
  to?: string;
}

function projectRange(r: DashboardRange): SQL[] {
  const c: SQL[] = [isNull(schema.project.deletedAt)];
  if (r.from) c.push(gte(schema.project.createdAt, new Date(`${r.from}T00:00:00`)));
  if (r.to) c.push(lte(schema.project.createdAt, new Date(`${r.to}T23:59:59`)));
  return c;
}

const n = (v: unknown) => Number(v ?? 0);

export async function getDashboardData(r: DashboardRange, drill: {block?: string; panchayat?: string}) {
  const db = getDb();
  const p = schema.project;
  const where = and(...projectRange(r));
  const today = todayIST();
  const in30 = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const weekAgo = new Date(Date.now() - 7 * 86400000);
  const fr = schema.financialReport;
  // Reports are cumulative to their period end: only the latest non-returned report per project counts.
  const latestFin = db
    .selectDistinctOn([fr.projectId], {
      projectId: fr.projectId,
      csrCommitment: fr.csrCommitment,
      fundsReleased: fr.fundsReleased,
      expenditureReported: fr.expenditureReported,
      expenditureVerified: sql<string>`case when ${fr.status} = 'VERIFIED' then ${fr.expenditureVerified} end`.as('latest_expenditure_verified'),
      otherSchemeFunding: fr.otherSchemeFunding,
    })
    .from(fr)
    .where(ne(fr.status, 'RETURNED'))
    .orderBy(fr.projectId, desc(fr.periodEnd), desc(fr.createdAt))
    .as('latest_fin');

  const [
    byStatus,
    bySector,
    byBlock,
    byDept,
    [projectMoney],
    [finMoney],
    [activePartnerships],
    interestRows,
    upcoming,
    overdue,
    pendingProgress,
    staleInterests,
    pendingFinancials,
  ] = await Promise.all([
    db.select({status: p.status, n: count()}).from(p).where(where).groupBy(p.status),
    db
      .select({sector: p.sector, n: count(), cost: sql<string>`coalesce(sum(${p.estimatedBudget}),0)`})
      .from(p)
      .where(where)
      .groupBy(p.sector),
    db
      .select({block: schema.administrativeUnit.name, n: count(), cost: sql<string>`coalesce(sum(${p.estimatedBudget}),0)`, ben: sql<string>`coalesce(sum(${p.targetBeneficiaries}),0)`})
      .from(p)
      .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, p.blockId))
      .where(where)
      .groupBy(schema.administrativeUnit.name)
      .orderBy(desc(count())),
    db
      .select({id: schema.department.id, name: schema.department.shortName, full: schema.department.name, n: count(), cost: sql<string>`coalesce(sum(${p.estimatedBudget}),0)`})
      .from(p)
      .innerJoin(schema.department, eq(schema.department.id, p.departmentId))
      .where(where)
      .groupBy(schema.department.id, schema.department.shortName, schema.department.name)
      .orderBy(desc(count())),
    db
      .select({
        estimated: sql<string>`coalesce(sum(${p.estimatedBudget}),0)`,
        approved: sql<string>`coalesce(sum(${p.approvedBudget}),0)`,
      })
      .from(p)
      .where(where),
    db
      .select({
        commitment: sql<string>`coalesce(sum(${latestFin.csrCommitment}),0)`,
        released: sql<string>`coalesce(sum(${latestFin.fundsReleased}),0)`,
        reported: sql<string>`coalesce(sum(${latestFin.expenditureReported}),0)`,
        verified: sql<string>`coalesce(sum(${latestFin.expenditureVerified}),0)`,
        other: sql<string>`coalesce(sum(${latestFin.otherSchemeFunding}),0)`,
      })
      .from(latestFin)
      .innerJoin(p, eq(p.id, latestFin.projectId))
      .where(where),
    db
      .select({n: count()})
      .from(schema.partnership)
      .innerJoin(p, eq(p.id, schema.partnership.projectId))
      .where(and(where, eq(schema.partnership.status, 'ACTIVE'))),
    db
      .select({status: schema.partnerInterest.status, n: count()})
      .from(schema.partnerInterest)
      .innerJoin(p, eq(p.id, schema.partnerInterest.projectId))
      .where(where)
      .groupBy(schema.partnerInterest.status),
    db
      .select({id: schema.milestone.id, title: schema.milestone.title, dueDate: schema.milestone.dueDate, status: schema.milestone.status, progress: schema.milestone.progressPercent, projectId: p.id, projectTitle: p.title, ref: p.referenceNumber})
      .from(schema.milestone)
      .innerJoin(p, eq(p.id, schema.milestone.projectId))
      .where(and(where, ne(schema.milestone.status, 'COMPLETED'), gte(schema.milestone.dueDate, today), lte(schema.milestone.dueDate, in30)))
      .orderBy(asc(schema.milestone.dueDate))
      .limit(8),
    db
      .select({id: schema.milestone.id, title: schema.milestone.title, dueDate: schema.milestone.dueDate, status: schema.milestone.status, projectId: p.id, projectTitle: p.title, ref: p.referenceNumber})
      .from(schema.milestone)
      .innerJoin(p, eq(p.id, schema.milestone.projectId))
      .where(and(where, ne(schema.milestone.status, 'COMPLETED'), lt(schema.milestone.dueDate, today)))
      .orderBy(asc(schema.milestone.dueDate))
      .limit(8),
    db
      .select({id: schema.progressUpdate.id, projectId: p.id, projectTitle: p.title, ref: p.referenceNumber, createdAt: schema.progressUpdate.createdAt})
      .from(schema.progressUpdate)
      .innerJoin(p, eq(p.id, schema.progressUpdate.projectId))
      .where(and(where, eq(schema.progressUpdate.status, 'SUBMITTED')))
      .orderBy(asc(schema.progressUpdate.createdAt))
      .limit(8),
    db
      .select({id: schema.partnerInterest.id, projectId: p.id, projectTitle: p.title, ref: p.referenceNumber, status: schema.partnerInterest.status, due: schema.partnerInterest.nextActionDue, createdAt: schema.partnerInterest.createdAt, org: schema.organization.displayName})
      .from(schema.partnerInterest)
      .innerJoin(p, eq(p.id, schema.partnerInterest.projectId))
      .innerJoin(schema.organization, eq(schema.organization.id, schema.partnerInterest.organizationId))
      .where(
        and(
          where,
          notInArray(schema.partnerInterest.status, ['CONVERTED', 'CLOSED']),
          sql`(${schema.partnerInterest.nextActionDue} < ${today} or (${schema.partnerInterest.status} = 'NEW' and ${schema.partnerInterest.createdAt} < ${weekAgo.toISOString()}))`,
        ),
      )
      .limit(8),
    db
      .select({n: count()})
      .from(schema.financialReport)
      .innerJoin(p, eq(p.id, schema.financialReport.projectId))
      .where(and(where, eq(schema.financialReport.status, 'SUBMITTED'))),
  ]);

  const st = (s: ProjectStatus[]) => byStatus.filter((x) => s.includes(x.status)).reduce((a, x) => a + n(x.n), 0);
  const delayedProjects = await db
    .select({id: p.id, title: p.title, ref: p.referenceNumber, updatedAt: p.updatedAt})
    .from(p)
    .where(and(where, eq(p.status, 'DELAYED')))
    .limit(8);
  const awaitingDecision = await db
    .select({id: p.id, title: p.title, ref: p.referenceNumber, updatedAt: p.updatedAt})
    .from(p)
    .where(and(where, eq(p.status, 'RECOMMENDED')))
    .limit(8);

  // Geography drill-down: district → block → panchayat → projects
  let drillLevel: 'district' | 'block' | 'panchayat' = 'district';
  let drillRows: Array<{label: string; n: number; cost: number; ben: number}> = byBlock.map((b) => ({label: b.block, n: n(b.n), cost: n(b.cost), ben: n(b.ben)}));
  let drillProjects: Array<{id: string; title: string; ref: string; status: ProjectStatus; sector: Sector; cost: string; village: string | null}> = [];
  if (drill.block) {
    drillLevel = 'block';
    const rows = await db
      .select({panchayat: p.panchayat, n: count(), cost: sql<string>`coalesce(sum(${p.estimatedBudget}),0)`, ben: sql<string>`coalesce(sum(${p.targetBeneficiaries}),0)`})
      .from(p)
      .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, p.blockId))
      .where(and(where, eq(schema.administrativeUnit.name, drill.block)))
      .groupBy(p.panchayat)
      .orderBy(desc(count()));
    drillRows = rows.map((x) => ({label: x.panchayat ?? 'Unspecified', n: n(x.n), cost: n(x.cost), ben: n(x.ben)}));
    if (drill.panchayat) {
      drillLevel = 'panchayat';
      drillProjects = await db
        .select({id: p.id, title: p.title, ref: p.referenceNumber, status: p.status, sector: p.sector, cost: p.estimatedBudget, village: p.village})
        .from(p)
        .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, p.blockId))
        .where(and(where, eq(schema.administrativeUnit.name, drill.block), drill.panchayat === 'Unspecified' ? isNull(p.panchayat) : eq(p.panchayat, drill.panchayat)))
        .orderBy(desc(p.estimatedBudget));
    }
  }

  const interestsTotal = interestRows.reduce((a, x) => a + n(x.n), 0);
  const interestsOpen = interestRows.filter((x) => !['CONVERTED', 'CLOSED'].includes(x.status)).reduce((a, x) => a + n(x.n), 0);

  return {
    kpis: {
      total: st([...byStatus.map((x) => x.status)].filter((s) => s !== 'ARCHIVED')),
      awaitingReview: st(['SUBMITTED', 'UNDER_REVIEW', 'CHANGES_REQUESTED']),
      awaitingDecision: st(['RECOMMENDED']),
      approvedForListing: st(['APPROVED_FOR_LISTING']),
      published: st(['PUBLISHED', 'INTEREST_RECEIVED', 'PARTNERSHIP_IN_PROGRESS']),
      activePartnerships: n(activePartnerships?.n),
      implementation: st(['IMPLEMENTATION']),
      delayed: st(['DELAYED']),
      completed: st(['COMPLETED', 'CLOSED']),
      interestsTotal,
      interestsOpen,
    },
    byStatus: byStatus.map((x) => ({status: x.status, n: n(x.n)})),
    bySector: bySector.map((x) => ({sector: x.sector, n: n(x.n), cost: n(x.cost)})).sort((a, b) => b.n - a.n),
    byBlock: byBlock.map((x) => ({block: x.block, n: n(x.n), cost: n(x.cost), ben: n(x.ben)})),
    byDept: byDept.map((x) => ({id: x.id, name: x.name ?? x.full, full: x.full, n: n(x.n), cost: n(x.cost)})),
    money: {
      estimated: n(projectMoney?.estimated),
      approved: n(projectMoney?.approved),
      commitment: n(finMoney?.commitment),
      released: n(finMoney?.released),
      reported: n(finMoney?.reported),
      verified: n(finMoney?.verified),
      other: n(finMoney?.other),
    },
    upcoming,
    attention: {
      delayedProjects,
      awaitingDecision,
      overdue,
      pendingProgress,
      staleInterests,
      pendingFinancials: n(pendingFinancials[0]?.n),
    },
    drill: {level: drillLevel, rows: drillRows, projects: drillProjects},
  };
}

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;
