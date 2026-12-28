/** The money figure a view is based on. Mixing them in one total would add promises to actual spending. */
export type MoneyBasis = 'verified' | 'commit' | 'estimated';

interface MoneyRow {
  estimatedBudget: number;
  fin: {verified: number; commit: number};
}

/** One project's amount on the given basis. */
export function amountOn(basis: MoneyBasis, row: MoneyRow): number {
  return basis === 'estimated' ? row.estimatedBudget : row.fin[basis];
}

/** The most certain figure these projects have: checked spending, else CSR promised, else estimated cost. */
export function moneyBasis(rows: readonly MoneyRow[]): MoneyBasis {
  if (rows.some((row) => row.fin.verified > 0)) return 'verified';
  if (rows.some((row) => row.fin.commit > 0)) return 'commit';
  return 'estimated';
}
