import 'server-only';
import {inArray} from 'drizzle-orm';
import {NO_FINANCE, latestFinanceByProject, withLedgerReleases, type FinanceReportRow, type FinanceTotals} from '@/lib/latest-finance';
import {getDb, schema} from '../db';
import type {ProjectStatus} from '../db/schema';
import {bucketForStatus} from '../sanction-stage';
import {getLedgerReleases} from './ledger-releases';

/** What every dashboard shows for a project or a group of projects. The DC page follows the same rules. */
export interface ProjectMoney {
  sanctioned: number;
  released: number;
  yetToRelease: number;
}

export const NO_MONEY: Readonly<ProjectMoney> = {sanctioned: 0, released: 0, yetToRelease: 0};

interface SanctionedProject {
  status: ProjectStatus;
  approvedBudget: string | null;
  estimatedBudget: string;
}

/** Nothing is sanctioned before the district approves the project. */
export function projectMoney(p: SanctionedProject, finance: FinanceTotals = NO_FINANCE): ProjectMoney {
  const sanctioned = bucketForStatus(p.status) === null ? 0 : Number(p.approvedBudget ?? p.estimatedBudget);
  return {sanctioned, released: finance.released, yetToRelease: sanctioned - finance.released};
}

export const addMoney = (a: ProjectMoney, b: ProjectMoney): ProjectMoney => ({
  sanctioned: a.sanctioned + b.sanctioned,
  released: a.released + b.released,
  yetToRelease: a.yetToRelease + b.yetToRelease,
});

/** Reported figures for these projects, together with what already left the district bank account. */
export async function financeOf(projectIds: string[], reports: readonly FinanceReportRow[]): Promise<Map<string, FinanceTotals>> {
  return withLedgerReleases(latestFinanceByProject(reports), await getLedgerReleases(projectIds));
}

/** The same figures when the reports are not loaded yet. */
export async function loadFinance(projectIds: string[]): Promise<Map<string, FinanceTotals>> {
  if (projectIds.length === 0) return new Map();
  return financeOf(projectIds, await getDb().select().from(schema.financialReport).where(inArray(schema.financialReport.projectId, projectIds)));
}
