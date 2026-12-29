import 'server-only';
import {inArray, sql} from 'drizzle-orm';
import {RELEASE_TYPES} from '@/lib/fund-labels';
import {getDb, schema} from '../db';

/** Money that left the district bank account for each project, by project id. */
export async function getLedgerReleases(): Promise<ReadonlyMap<string, number>> {
  const rows = await getDb()
    .select({projectId: schema.csrFundEntry.projectId, total: sql<string>`coalesce(sum(${schema.csrFundEntry.amount}),0)`})
    .from(schema.csrFundEntry)
    .where(inArray(schema.csrFundEntry.entryType, [...RELEASE_TYPES]))
    .groupBy(schema.csrFundEntry.projectId);
  return new Map(rows.flatMap((r) => (r.projectId ? [[r.projectId, Number(r.total)] as const] : [])));
}

/** The day of the latest release for each project, by project id. */
export async function getLastReleaseDates(): Promise<ReadonlyMap<string, string>> {
  const rows = await getDb()
    .select({projectId: schema.csrFundEntry.projectId, date: sql<string>`max(${schema.csrFundEntry.transactionDate})::text`})
    .from(schema.csrFundEntry)
    .where(inArray(schema.csrFundEntry.entryType, [...RELEASE_TYPES]))
    .groupBy(schema.csrFundEntry.projectId);
  return new Map(rows.flatMap((r) => (r.projectId ? [[r.projectId, r.date] as const] : [])));
}
