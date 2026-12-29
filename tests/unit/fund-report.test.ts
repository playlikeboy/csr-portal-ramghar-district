import {describe, expect, it} from 'vitest';
import {buildFundReport} from '@/server/services/fund-report';
import type {FundDashboard} from '@/server/services/funds';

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
});
