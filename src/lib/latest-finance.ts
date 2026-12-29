/** The money columns of a financial report. Numeric database columns arrive as strings. */
export interface FinanceReportRow {
  projectId: string;
  /** Who filed the report. Funders and agencies each report on the same project. */
  organizationId: string | null;
  status: string;
  /** Last day the report covers, as YYYY-MM-DD. */
  periodEnd: string;
  createdAt: Date | string;
  csrCommitment: string | null;
  fundsReleased: string | null;
  expenditureReported: string | null;
  expenditureVerified: string | null;
  otherSchemeFunding: string | null;
}

export interface FinanceTotals {
  commit: number;
  released: number;
  reported: number;
  verified: number;
  other: number;
}

export const NO_FINANCE: Readonly<FinanceTotals> = {commit: 0, released: 0, reported: 0, verified: 0, other: 0};

type FinanceField = 'csrCommitment' | 'fundsReleased' | 'expenditureReported' | 'expenditureVerified' | 'otherSchemeFunding';

const isNewer = (a: FinanceReportRow, b: FinanceReportRow): boolean =>
  a.periodEnd === b.periodEnd ? new Date(a.createdAt).getTime() > new Date(b.createdAt).getTime() : a.periodEnd > b.periodEnd;

/** Splits rows into lists that share a key. */
function groupBy<T>(rows: readonly T[], keyOf: (row: T) => string): Map<string, readonly T[]> {
  const groups = new Map<string, readonly T[]>();
  for (const row of rows) groups.set(keyOf(row), [...(groups.get(keyOf(row)) ?? []), row]);
  return groups;
}

/** The newest filled-in value. A report that leaves a column blank says nothing about it, so it is skipped. */
function newestValue(reports: readonly FinanceReportRow[], field: FinanceField): number {
  const filled = reports.filter((report) => report[field] !== null);
  if (filled.length === 0) return 0;
  return Number(filled.reduce((newest, report) => (isNewer(report, newest) ? report : newest))[field]);
}

/** One organisation's figures for one project. Verified spend comes from its newest verified report. */
function organizationTotals(reports: readonly FinanceReportRow[]): FinanceTotals {
  return {
    commit: newestValue(reports, 'csrCommitment'),
    released: newestValue(reports, 'fundsReleased'),
    reported: newestValue(reports, 'expenditureReported'),
    verified: newestValue(
      reports.filter((report) => report.status === 'VERIFIED'),
      'expenditureVerified',
    ),
    other: newestValue(reports, 'otherSchemeFunding'),
  };
}

const organizationKey = (report: FinanceReportRow): string => report.organizationId ?? '';

const usable = (reports: readonly FinanceReportRow[]): FinanceReportRow[] => reports.filter((report) => report.status !== 'RETURNED');

/**
 * Money per project, from each organisation's latest figures. Returned reports are left out.
 *
 * Partners enter cumulative figures up to `periodEnd`, so adding one organisation's reports together
 * counts the same money more than once. Across organisations, commitments add up because each funder
 * states its own. The other columns describe the same money seen by the funder and by the agency, so
 * the largest figure is used: it never counts a rupee twice.
 */
export function latestFinanceByProject(reports: readonly FinanceReportRow[]): Map<string, FinanceTotals> {
  return new Map(
    [...groupBy(usable(reports), (report) => report.projectId)].map(([projectId, projectReports]) => {
      const organizations = [...groupBy(projectReports, organizationKey).values()].map(organizationTotals);
      return [
        projectId,
        organizations.reduce((total, own) => ({
          commit: total.commit + own.commit,
          released: Math.max(total.released, own.released),
          reported: Math.max(total.reported, own.reported),
          verified: Math.max(total.verified, own.verified),
          other: Math.max(total.other, own.other),
        })),
      ];
    }),
  );
}

/**
 * The same totals, with money that already left the district bank account. A release can be in the passbook
 * before any report mentions it, so the larger figure is the released one.
 */
export function withLedgerReleases(byProject: ReadonlyMap<string, FinanceTotals>, ledger: ReadonlyMap<string, number>): Map<string, FinanceTotals> {
  return new Map(
    [...new Set([...byProject.keys(), ...ledger.keys()])].map((id) => {
      const own = byProject.get(id) ?? NO_FINANCE;
      return [id, {...own, released: Math.max(own.released, ledger.get(id) ?? 0)}];
    }),
  );
}

/** Money per organisation: its latest figures for each project, added over its projects. */
export function latestFinanceByOrganization(reports: readonly FinanceReportRow[]): Map<string, FinanceTotals> {
  const named = usable(reports).filter((report) => report.organizationId !== null);
  return new Map(
    [...groupBy(named, organizationKey)].map(([organizationId, ownReports]) => [
      organizationId,
      [...groupBy(ownReports, (report) => report.projectId).values()].map(organizationTotals).reduce(addFinance, NO_FINANCE),
    ]),
  );
}

/** Adds figures of different projects, column by column. */
export function addFinance(a: FinanceTotals, b: FinanceTotals): FinanceTotals {
  return {
    commit: a.commit + b.commit,
    released: a.released + b.released,
    reported: a.reported + b.reported,
    verified: a.verified + b.verified,
    other: a.other + b.other,
  };
}
