import {describe, expect, it} from 'vitest';
import {sanctionedOf, sectorTotals} from '@/lib/sanctioned';
import {SECTORS, type Sector} from '@/server/db/schema';

const row = (sector: Sector, approvedBudget: number | null, targetBeneficiaries: number | null = null) => ({
  sector,
  approvedBudget,
  targetBeneficiaries,
  // Spending and promises must never show up in a sanctioned figure.
  estimatedBudget: 999,
  fin: {commit: 777, verified: 555},
});

describe('sanctionedOf', () => {
  it('is the amount sanctioned to the project, not the amount spent, promised or estimated', () => {
    expect(sanctionedOf(row('HEALTHCARE', 500_000))).toBe(500_000);
  });

  it('is zero while no amount is sanctioned', () => {
    expect(sanctionedOf(row('HEALTHCARE', null))).toBe(0);
  });
});

describe('sectorTotals', () => {
  it('gives each sector the sanctioned amount of its own projects', () => {
    const totals = sectorTotals([row('HEALTHCARE', 500_000, 20_000), row('HEALTHCARE', 100_000), row('RURAL_DEVELOPMENT', 777_454, 4_353)]);
    expect(totals.find((s) => s.sector === 'HEALTHCARE')).toEqual({sector: 'HEALTHCARE', projects: 2, amount: 600_000, beneficiaries: 20_000});
    expect(totals.find((s) => s.sector === 'RURAL_DEVELOPMENT')).toEqual({sector: 'RURAL_DEVELOPMENT', projects: 1, amount: 777_454, beneficiaries: 4_353});
  });

  it('adds up to the total sanctioned amount', () => {
    const rows = [row('EDUCATION', 250_000), row('SPORTS', null), row('NUTRITION', 750_000)];
    const total = rows.reduce((sum, r) => sum + sanctionedOf(r), 0);
    expect(sectorTotals(rows).reduce((sum, s) => sum + s.amount, 0)).toBe(total);
  });

  it('lists every sector, with zeros where there is no project', () => {
    const totals = sectorTotals([]);
    expect(totals.map((s) => s.sector)).toEqual([...SECTORS]);
    expect(totals.every((s) => s.amount === 0 && s.projects === 0)).toBe(true);
  });
});
