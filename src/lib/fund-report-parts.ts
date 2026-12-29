/** The lists on the Funds page that can be downloaded. */
export const FUND_REPORT_PARTS = {
  ledger: 'District CSR bank ledger',
  sanctions: 'Project sanctions',
  submissions: 'Company fund transfers',
  reconciliations: 'Bank reconciliations',
} as const;

export type FundReportPart = keyof typeof FUND_REPORT_PARTS;
export const isFundReportPart = (v: string | null): v is FundReportPart => v !== null && Object.hasOwn(FUND_REPORT_PARTS, v);

export const SUBMISSION_STATUSES = ['PENDING', 'APPROVED', 'RETURNED', 'WITHDRAWN'] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];
