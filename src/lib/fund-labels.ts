/** Names of the bank ledger entry types, as officers read them. */
export const ENTRY_TYPE_LABEL: Record<string, string> = {
  COMPANY_RECEIPT: 'Direct CSR deposit',
  INTEREST_CREDIT: 'Monthly bank interest',
  LEGACY_RECEIPT: 'Prior-year corpus receipt',
  OTHER_RECEIPT: 'Other receipt',
  PROJECT_RELEASE: 'Project release',
  REVERSAL: 'Reversal',
};
