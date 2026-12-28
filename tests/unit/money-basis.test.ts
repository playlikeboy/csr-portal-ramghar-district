import {describe, expect, it} from 'vitest';
import {amountOn, moneyBasis} from '@/lib/money-basis';

const row = (estimatedBudget: number, commit = 0, verified = 0) => ({estimatedBudget, fin: {commit, verified}});

describe('moneyBasis', () => {
  it('uses estimated cost when nothing is promised or spent', () => {
    expect(moneyBasis([row(500), row(300)])).toBe('estimated');
  });

  it('uses CSR promised once any project has a commitment', () => {
    expect(moneyBasis([row(500), row(300, 200)])).toBe('commit');
  });

  it('uses checked spending once any project has some', () => {
    expect(moneyBasis([row(500, 400), row(300, 200, 50)])).toBe('verified');
  });

  it('falls back to estimated cost for an empty list', () => {
    expect(moneyBasis([])).toBe('estimated');
  });
});

describe('amountOn', () => {
  it('never swaps in a different figure when the chosen one is zero', () => {
    const rows = [row(500, 400), row(300, 200, 50)];
    expect(rows.map((r) => amountOn('verified', r))).toEqual([0, 50]);
  });

  it('reads each basis from its own field', () => {
    const r = row(300, 200, 50);
    expect([amountOn('estimated', r), amountOn('commit', r), amountOn('verified', r)]).toEqual([300, 200, 50]);
  });
});
