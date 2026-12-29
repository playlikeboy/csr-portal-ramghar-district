import 'server-only';
import {formatDate} from '@/lib/format';
import {ENTRY_TYPE_LABEL} from '@/lib/fund-labels';
import {FUND_REPORT_PARTS, type FundReportPart, type SubmissionStatus} from '@/lib/fund-report-parts';
import type {FundDashboard} from './funds';
import {makeTable, type Cell, type ReportColumn, type ReportTable} from './reports';

/* The lists on the Funds page as downloadable tables. */

type Row = Record<string, Cell>;
type Sheet = {columns: ReportColumn[]; rows: Row[]; totals?: Row; notes: string[]};

const PAISE = 100;
/** Adding rupees as decimals drifts (0.1 + 0.2), so sums are taken in whole paise. */
const toPaise = (v: unknown) => Math.round(Number(v ?? 0) * PAISE);
const total = (rows: Row[], key: string) => rows.reduce((sum, r) => sum + toPaise(r[key]), 0) / PAISE;

/** Like a passbook: oldest first, with the balance after each entry. */
function ledgerSheet(data: FundDashboard): Sheet {
  let balance = toPaise(data.position?.openingBalance);
  const opening: Row = {date: formatDate(data.account?.openingBalanceDate), type: 'Opening balance', balance: balance / PAISE};
  const rows = [...data.entries].reverse().map((e): Row => {
    const isCredit = e.direction === 'CREDIT';
    balance += isCredit ? toPaise(e.amount) : -toPaise(e.amount);
    return {
      date: formatDate(e.transactionDate),
      type: ENTRY_TYPE_LABEL[e.entryType] ?? e.entryType,
      source: e.sourceName ?? e.organizationName,
      narration: e.narration,
      project: e.projectReference,
      reference: e.bankReference,
      moneyIn: isCredit ? Number(e.amount) : null,
      moneyOut: isCredit ? null : Number(e.amount),
      balance: balance / PAISE,
    };
  });
  return {
    columns: [
      {key: 'date', label: 'Date', kind: 'date', width: 0.8},
      {key: 'type', label: 'Type', kind: 'text', width: 1.1},
      {key: 'source', label: 'Source', kind: 'text', width: 1.5},
      {key: 'narration', label: 'Narration', kind: 'text', width: 2},
      {key: 'project', label: 'Project', kind: 'text', width: 1.1},
      {key: 'reference', label: 'Bank reference', kind: 'text', width: 1.1},
      {key: 'moneyIn', label: 'Money in', kind: 'money'},
      {key: 'moneyOut', label: 'Money out', kind: 'money'},
      {key: 'balance', label: 'Balance', kind: 'money'},
    ],
    rows: [opening, ...rows],
    totals: {date: 'Total', moneyIn: total(rows, 'moneyIn'), moneyOut: total(rows, 'moneyOut'), balance: balance / PAISE},
    notes: ['Oldest entry first. Balance is the opening balance plus money in, less money out, up to that entry.'],
  };
}

function sanctionsSheet(data: FundDashboard): Sheet {
  const rows = data.allocations.map((a): Row => ({
    date: formatDate(a.allocationDate),
    order: a.allocationReference,
    project: a.projectReference,
    title: a.projectTitle,
    source: a.companyName ?? a.sourceName ?? 'District fund',
    sanctioned: Number(a.amount),
    released: a.released,
    remaining: a.remaining,
  }));
  return {
    columns: [
      {key: 'date', label: 'Date', kind: 'date', width: 0.8},
      {key: 'order', label: 'Order reference', kind: 'text', width: 1.2},
      {key: 'project', label: 'Project', kind: 'text', width: 1.1},
      {key: 'title', label: 'Title', kind: 'text', width: 2.4},
      {key: 'source', label: 'Source', kind: 'text', width: 1.5},
      {key: 'sanctioned', label: 'Sanctioned', kind: 'money'},
      {key: 'released', label: 'Released', kind: 'money'},
      {key: 'remaining', label: 'Remaining', kind: 'money'},
    ],
    rows,
    totals: {date: 'Total', sanctioned: total(rows, 'sanctioned'), released: total(rows, 'released'), remaining: total(rows, 'remaining')},
    notes: ['Remaining is the sanctioned amount less the money released against that order.'],
  };
}

const STATUS_LABEL: Record<string, string> = {PENDING: 'Pending', APPROVED: 'Approved', RETURNED: 'Returned', WITHDRAWN: 'Withdrawn'};

function submissionsSheet(data: FundDashboard, status: SubmissionStatus | null): Sheet {
  const rows = data.partnerSubmissions
    .filter((s) => status === null || s.status === status)
    .map((s): Row => ({
      date: formatDate(s.transactionDate),
      company: s.organizationName,
      project: s.projectReference,
      year: s.financialYear,
      mode: s.paymentMode,
      reference: s.bankReference,
      amount: Number(s.amount),
      status: STATUS_LABEL[s.status] ?? s.status,
      reviewer: s.reviewedByName,
      comment: s.reviewComment,
    }));
  return {
    columns: [
      {key: 'date', label: 'Date', kind: 'date', width: 0.8},
      {key: 'company', label: 'Company', kind: 'text', width: 1.8},
      {key: 'project', label: 'Project', kind: 'text', width: 1.1},
      {key: 'year', label: 'Financial year', kind: 'text', width: 0.8},
      {key: 'mode', label: 'Payment mode', kind: 'text', width: 0.8},
      {key: 'reference', label: 'Bank reference', kind: 'text', width: 1.2},
      {key: 'amount', label: 'Amount', kind: 'money'},
      {key: 'status', label: 'Status', kind: 'text', width: 0.7},
      {key: 'reviewer', label: 'Reviewed by', kind: 'text', width: 1.2},
      {key: 'comment', label: 'Remark', kind: 'text', width: 1.6},
    ],
    rows,
    totals: {date: 'Total', amount: total(rows, 'amount')},
    notes: ['Transfers reported by companies. Only approved transfers are part of the bank ledger.'],
  };
}

function reconciliationsSheet(data: FundDashboard): Sheet {
  return {
    columns: [
      {key: 'date', label: 'Statement date', kind: 'date'},
      {key: 'reference', label: 'Reference', kind: 'text', width: 1.6},
      {key: 'statement', label: 'Statement balance', kind: 'money'},
      {key: 'ledger', label: 'Ledger balance', kind: 'money'},
      {key: 'variance', label: 'Variance', kind: 'money'},
    ],
    rows: data.reconciliations.map((r) => ({
      date: formatDate(r.statementDate),
      reference: r.statementReference,
      statement: Number(r.statementClosingBalance),
      ledger: Number(r.ledgerBalance),
      variance: Number(r.variance),
    })),
    notes: ['Variance is the bank statement balance less the ledger balance on that date.'],
  };
}

export function buildFundReport(data: FundDashboard, part: FundReportPart, status: SubmissionStatus | null = null): ReportTable {
  const sheet = {
    ledger: () => ledgerSheet(data),
    sanctions: () => sanctionsSheet(data),
    submissions: () => submissionsSheet(data, status),
    reconciliations: () => reconciliationsSheet(data),
  }[part]();
  const account = data.account ? `${data.account.accountName}, ${data.account.bankName}` : 'No bank account set up';
  return makeTable({
    title: FUND_REPORT_PARTS[part],
    description: `${FUND_REPORT_PARTS[part]} as recorded in Ramgarh CSR Connect.`,
    filtersText: part === 'submissions' ? (status ? `${STATUS_LABEL[status]} transfers` : 'All transfers') : account,
    hasDemoData: false,
    ...sheet,
  });
}
