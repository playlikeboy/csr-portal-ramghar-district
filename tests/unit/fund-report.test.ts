import {describe, expect, it} from 'vitest';
import {buildFundReport} from '@/server/services/fund-report';
import type {FundDashboard} from '@/server/services/funds';
import {renderCsv} from '@/server/services/reports';

const entry = (over: Record<string, unknown>) => ({entryType: 'COMPANY_RECEIPT', direction: 'CREDIT', amount: '0', transactionDate: '2026-05-01', bankReference: null, sourceName: null, organizationName: null, narration: '', projectReference: null, ...over});

/** Newest first, as the page gets them. */
const data = {
  account: {accountName: 'District CSR Fund', bankName: 'SBI', openingBalanceDate: '2026-04-01'},
  position: {openingBalance: 1000},
  entries: [
    entry({entryType: 'DIRECT_RELEASE', direction: 'DEBIT', amount: '500.20', transactionDate: '2026-06-10', projectReference: 'RMG-1'}),
    entry({entryType: 'INTEREST_CREDIT', amount: '0.10', transactionDate: '2026-05-31', sourceName: 'Bank'}),
    entry({amount: '0.20', organizationName: 'Coal Company'}),
  ],
  allocations: [{allocationDate: '2026-05-02', allocationReference: 'ORD-1', projectReference: 'RMG-1', projectTitle: 'School', companyName: null, sourceName: 'Bank', amount: '900', released: 400, remaining: 500}],
  partnerSubmissions: [
    {transactionDate: '2026-05-01', organizationName: 'A', amount: '10', status: 'PENDING'},
    {transactionDate: '2026-05-02', organizationName: 'B', amount: '20', status: 'APPROVED'},
  ],
  reconciliations: [],
} as unknown as FundDashboard;

describe('buildFundReport', () => {
  it('lists the ledger like a passbook, with the balance after each entry', () => {
    const t = buildFundReport(data, 'ledger');

    expect(t.rows.map((r) => r.type)).toEqual(['Opening balance', 'Direct CSR deposit', 'Monthly bank interest', 'Project release']);
    expect(t.rows.map((r) => r.balance)).toEqual([1000, 1000.2, 1000.3, 500.1]);
    expect(t.rows[1]).toMatchObject({source: 'Coal Company', moneyIn: 0.2, moneyOut: null});
    expect(t.totals).toMatchObject({moneyIn: 0.3, moneyOut: 500.2, balance: 500.1});
  });

  it('totals the sanctions', () => {
    expect(buildFundReport(data, 'sanctions').totals).toMatchObject({sanctioned: 900, released: 400, remaining: 500});
  });

  it('keeps only the chosen status of company transfers', () => {
    expect(buildFundReport(data, 'submissions').rows.map((r) => r.company)).toEqual(['A', 'B']);
    expect(buildFundReport(data, 'submissions', 'APPROVED').rows.map((r) => r.company)).toEqual(['B']);
  });

  it('makes an empty table when nothing is recorded', () => {
    expect(buildFundReport(data, 'reconciliations').rows).toEqual([]);
  });

  it('writes a minus balance as a number, and text that looks like a formula as text', () => {
    const overdrawn = {...data, position: {openingBalance: 0}, entries: [entry({entryType: 'DIRECT_RELEASE', direction: 'DEBIT', amount: '75.5', narration: '=1+1'})]} as unknown as FundDashboard;
    const line = new TextDecoder().decode(renderCsv(buildFundReport(overdrawn, 'ledger'))).split('\r\n').find((l) => l.includes('Project release'))!;

    expect(line.endsWith(',75.5,-75.5')).toBe(true);
    expect(line).toContain(`"'=1+1"`);
  });
});
