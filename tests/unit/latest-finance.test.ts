import {describe, expect, test} from 'vitest';
import {latestFinanceByOrganization, latestFinanceByProject, withLedgerReleases, type FinanceReportRow} from '@/lib/latest-finance';

const report = (over: Partial<FinanceReportRow>): FinanceReportRow => ({
  projectId: 'p1',
  organizationId: 'company',
  status: 'VERIFIED',
  periodEnd: '2026-03-31',
  createdAt: '2026-04-01T00:00:00Z',
  csrCommitment: '1000',
  fundsReleased: '500',
  expenditureReported: '400',
  expenditureVerified: '300',
  otherSchemeFunding: null,
  ...over,
});

describe('latestFinanceByProject', () => {
  test('uses only the newest period instead of adding cumulative reports together', () => {
    const totals = latestFinanceByProject([
      report({periodEnd: '2026-06-30', expenditureReported: '900', expenditureVerified: '800'}),
      report({periodEnd: '2026-03-31'}),
    ]);
    expect(totals.get('p1')).toEqual({commit: 1000, released: 500, reported: 900, verified: 800, other: 0});
  });

  test('does not depend on the order of the rows', () => {
    const older = report({periodEnd: '2026-03-31'});
    const newer = report({periodEnd: '2026-06-30', expenditureReported: '900'});
    expect(latestFinanceByProject([older, newer])).toEqual(latestFinanceByProject([newer, older]));
  });

  test('ignores a returned report and keeps the last good one', () => {
    const totals = latestFinanceByProject([report({}), report({periodEnd: '2026-06-30', status: 'RETURNED', csrCommitment: '9999'})]);
    expect(totals.get('p1')?.commit).toBe(1000);
  });

  test('keeps the company commitment when the agency reports later', () => {
    const totals = latestFinanceByProject([
      report({}),
      report({organizationId: 'agency', periodEnd: '2026-06-30', csrCommitment: null, expenditureReported: '900', expenditureVerified: '800'}),
    ]);
    expect(totals.get('p1')).toEqual({commit: 1000, released: 500, reported: 900, verified: 800, other: 0});
  });

  test('adds the commitments of co-funders but not the spending both sides report', () => {
    const totals = latestFinanceByProject([report({}), report({organizationId: 'second-company', csrCommitment: '250'})]);
    expect(totals.get('p1')).toEqual({commit: 1250, released: 500, reported: 400, verified: 300, other: 0});
  });

  test('keeps verified spend while a newer report waits for review', () => {
    const totals = latestFinanceByProject([
      report({}),
      report({periodEnd: '2026-06-30', status: 'SUBMITTED', expenditureReported: '900', expenditureVerified: null}),
    ]);
    expect(totals.get('p1')).toMatchObject({reported: 900, verified: 300});
  });

  test('keeps an earlier figure when a newer report leaves that column blank', () => {
    const totals = latestFinanceByProject([report({}), report({periodEnd: '2026-06-30', csrCommitment: null, fundsReleased: null})]);
    expect(totals.get('p1')).toMatchObject({commit: 1000, released: 500});
  });

  test('takes a newer zero as a real figure', () => {
    const totals = latestFinanceByProject([report({}), report({periodEnd: '2026-06-30', fundsReleased: '0'})]);
    expect(totals.get('p1')?.released).toBe(0);
  });

  test('never counts verified spend from an unverified report', () => {
    const totals = latestFinanceByProject([report({status: 'SUBMITTED', expenditureVerified: '300'})]);
    expect(totals.get('p1')).toMatchObject({reported: 400, verified: 0});
  });

  test('uses the later submission when two reports cover the same period', () => {
    const totals = latestFinanceByProject([
      report({createdAt: new Date('2026-04-05T00:00:00Z'), fundsReleased: '700'}),
      report({createdAt: '2026-04-01T00:00:00Z', fundsReleased: '500'}),
    ]);
    expect(totals.get('p1')?.released).toBe(700);
  });

  test('leaves out projects whose only report was returned', () => {
    expect(latestFinanceByProject([report({status: 'RETURNED'})]).has('p1')).toBe(false);
  });
});

describe('latestFinanceByOrganization', () => {
  test('adds an organisation\'s latest figures over its projects', () => {
    const totals = latestFinanceByOrganization([
      report({}),
      report({periodEnd: '2026-06-30', expenditureReported: '900'}),
      report({projectId: 'p2', csrCommitment: '50', expenditureReported: '40'}),
      report({organizationId: 'agency', csrCommitment: null}),
    ]);
    expect(totals.get('company')).toMatchObject({commit: 1050, reported: 940});
    expect(totals.get('agency')).toMatchObject({commit: 0, reported: 400});
  });

  test('leaves out reports with no organisation', () => {
    expect(latestFinanceByOrganization([report({organizationId: null})]).size).toBe(0);
  });
});

describe('withLedgerReleases', () => {
  test('shows money that left the bank before a report mentions it, and never counts it twice', () => {
    const reported = latestFinanceByProject([report({}), report({projectId: 'p2', fundsReleased: '900'})]);
    const totals = withLedgerReleases(reported, new Map([['p1', 700], ['p2', 200], ['p3', 50]]));
    expect([totals.get('p1')?.released, totals.get('p2')?.released, totals.get('p3')?.released]).toEqual([700, 900, 50]);
    expect(totals.get('p1')).toMatchObject({commit: 1000, reported: 400, verified: 300});
    expect(reported.get('p1')?.released).toBe(500);
  });
});
