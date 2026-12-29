/**
 * The CSR rule in Section 135 of the Companies Act, 2013, as explained in MCA General Circular 14/2021.
 * A Bill in Parliament would raise the profit limit. When the law changes, update `CSR_RULE` and `checkedOn` together.
 * Company figures are in crore rupees, as balance sheets state them. Results are in rupees.
 */
export const CSR_RULE = {
  netWorthCr: 500,
  turnoverCr: 1000,
  netProfitCr: 5,
  spendRate: 0.02,
  /** Up to this amount the board itself may do the work of a CSR committee. */
  noCommitteeUpTo: 50_00_000,
  adminRate: 0.05,
  /** A company whose average obligation over three years reaches this must study the impact of its large projects. */
  impactStudyFrom: 10_00_00_000,
  checkedOn: '2026-12-29',
  source: 'https://www.mca.gov.in',
} as const;

export const RUPEES_PER_CRORE = 1_00_00_000;

export type CsrTest = 'netWorth' | 'turnover' | 'netProfit';

export interface CompanyFigures {
  netWorth: number | null;
  turnover: number | null;
  /** Profit before tax of the last three years, latest first. A young company leaves the missing years empty. */
  profits: readonly (number | null)[];
}

export interface CsrObligation {
  /** The limits the company reached last year. One is enough. */
  testsMet: CsrTest[];
  /** Null until a profit is entered. */
  averageProfit: number | null;
  minimumSpend: number | null;
  needsCommittee: boolean;
  adminCap: number;
  /** Judged on this year's amount, as past obligations are not asked for. So the answer is only "may be needed". */
  mayNeedImpactStudy: boolean;
}

/** Two per cent of an average profit given in crore, in rupees. A loss creates no obligation. */
export function twoPercentOf(averageProfitCr: number): number {
  return Math.max(0, Math.round(averageProfitCr * RUPEES_PER_CRORE * CSR_RULE.spendRate));
}

export function csrObligation({netWorth, turnover, profits}: CompanyFigures): CsrObligation {
  const testsMet: CsrTest[] = [];
  if (netWorth !== null && netWorth >= CSR_RULE.netWorthCr) testsMet.push('netWorth');
  if (turnover !== null && turnover >= CSR_RULE.turnoverCr) testsMet.push('turnover');
  const lastProfit = profits[0] ?? null;
  if (lastProfit !== null && lastProfit >= CSR_RULE.netProfitCr) testsMet.push('netProfit');

  const known = profits.filter((p): p is number => p !== null);
  const averageProfit = known.length > 0 ? known.reduce((sum, p) => sum + p, 0) / known.length : null;
  const applies = testsMet.length > 0;
  const minimumSpend = averageProfit === null ? null : applies ? twoPercentOf(averageProfit) : 0;
  const spend = minimumSpend ?? 0;
  return {
    testsMet,
    averageProfit,
    minimumSpend,
    needsCommittee: spend > CSR_RULE.noCommitteeUpTo,
    adminCap: Math.round(spend * CSR_RULE.adminRate),
    mayNeedImpactStudy: spend >= CSR_RULE.impactStudyFrom,
  };
}
