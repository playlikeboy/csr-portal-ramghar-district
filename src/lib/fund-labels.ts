/** The debit that belongs to a project an officer added directly. It follows that project's released amount. */
export const DIRECT_RELEASE = 'DIRECT_RELEASE';

/** Tax the bank took from the account, such as TDS on interest. It lowers the fund: that money never reached the district. */
export const TAX_DEDUCTION = 'TAX_DEDUCTION';

/** Names of the bank ledger entry types, as officers read them. */
export const ENTRY_TYPE_LABEL: Record<string, string> = {
  COMPANY_RECEIPT: 'Direct CSR deposit',
  INTEREST_CREDIT: 'Monthly bank interest',
  [TAX_DEDUCTION]: 'Bank tax deducted',
  LEGACY_RECEIPT: 'Prior-year corpus receipt',
  OTHER_RECEIPT: 'Other receipt',
  PROJECT_RELEASE: 'Project release',
  [DIRECT_RELEASE]: 'Project release',
  REVERSAL: 'Reversal',
};

/** The debits that pay for a project: a release against a sanction, or the money of a directly added project. */
export const RELEASE_TYPES = ['PROJECT_RELEASE', DIRECT_RELEASE] as const;
