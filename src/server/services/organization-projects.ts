import 'server-only';
import {and, count, desc, eq, isNull, sql, type AnyColumn, type SQL} from 'drizzle-orm';
import {getDb, schema} from '../db';
import {loadFinance, projectMoney} from './project-money';

const p = schema.project;

/**
 * True for a project the organisation takes part in. There are two ways in: a recorded partnership, or the
 * officer naming it as the company or agency of a project added directly. Ending the partnership closes both.
 * A report the organisation filed itself proves nothing, so that naming another company closes its access.
 */
export function isProjectOf(organizationId: string | AnyColumn): SQL<boolean> {
  const partnerships = sql`from ${schema.partnership} ps join ${schema.partnershipParty} pp on pp.partnership_id = ps.id where ps.project_id = ${p.id} and pp.organization_id = ${organizationId}`;
  return sql<boolean>`(
    exists (select 1 ${partnerships} and ps.status <> 'TERMINATED')
    or (
      ${p.isHistorical}
      and not exists (select 1 ${partnerships} and ps.status = 'TERMINATED')
      and (
        exists (select 1 from ${schema.financialReport} fr join ${schema.user} filer on filer.id = fr.submitted_by where fr.project_id = ${p.id} and fr.organization_id = ${organizationId} and filer.organization_id is null)
        or exists (select 1 from ${schema.milestone} ms where ms.project_id = ${p.id} and ms.owner_organization_id = ${organizationId})
      )
    )
  )`;
}

export async function organizationProjectIds(organizationId: string): Promise<string[]> {
  const rows = await getDb().select({id: p.id}).from(p).where(and(isNull(p.deletedAt), isProjectOf(organizationId)));
  return rows.map((r) => r.id);
}

export async function isOrganizationProject(organizationId: string, projectId: string): Promise<boolean> {
  const rows = await getDb().select({id: p.id}).from(p).where(and(eq(p.id, projectId), isNull(p.deletedAt), isProjectOf(organizationId))).limit(1);
  return rows.length > 0;
}

/** How many projects each organisation takes part in, by organisation id. */
export async function countProjectsByOrganization(): Promise<ReadonlyMap<string, number>> {
  const rows = await getDb()
    .select({id: schema.organization.id, n: count()})
    .from(schema.organization)
    .innerJoin(p, and(isNull(p.deletedAt), isProjectOf(schema.organization.id)))
    .groupBy(schema.organization.id);
  return new Map(rows.map((r) => [r.id, r.n]));
}

/** An organisation's projects with their money, newest first. */
export async function listOrganizationProjects(organizationId: string) {
  const rows = await getDb()
    .select({id: p.id, title: p.title, referenceNumber: p.referenceNumber, status: p.status, approvedBudget: p.approvedBudget, estimatedBudget: p.estimatedBudget})
    .from(p)
    .where(and(isNull(p.deletedAt), isProjectOf(organizationId)))
    .orderBy(desc(p.createdAt));
  const finance = await loadFinance(rows.map((r) => r.id));
  return rows.map((r) => ({...r, money: projectMoney(r, finance.get(r.id))}));
}
