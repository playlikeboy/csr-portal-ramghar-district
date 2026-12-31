'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {
  RiAddCircleLine,
  RiBankLine,
  RiCheckboxCircleLine,
  RiCheckLine,
  RiCloseLine,
  RiDownloadLine,
  RiFileTextLine,
  RiPercentLine,
  RiUploadCloud2Line,
} from '@remixicon/react';
import {FrozenBanner, FrozenChip} from '@/components/admin/frozen';
import {FundAccountActions, FundEntryActions, SanctionDeleteButton} from '@/components/admin/fund-record-actions';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {Select, SelectItem} from '@/components/base/select/select';
import {Tab, TabList, TabPanel, Tabs} from '@/components/base/tabs/tabs';
import {Textarea} from '@/components/base/textarea/textarea';
import {BankTaxCard} from './bank-tax-card';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {ExportButtons} from '@/components/reports/export-buttons';
import {AlertBanner, EmptyStateCard, KpiTile, SurfaceCard, ToneChip} from '@/components/ui/common';
import {ListPagination, usePagedList} from '@/components/ui/list-pagination';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {formatDate, formatINR, formatINRCompact, todayIST} from '@/lib/format';
import {ENTRY_TYPE_LABEL} from '@/lib/fund-labels';
import {FUND_REPORT_PARTS, type FundReportPart} from '@/lib/fund-report-parts';
import {oneOf, useUrlChoice} from '@/lib/use-url-choice';
import {
  allocateFundAction,
  createFundAccountAction,
  reconcileFundAction,
  recordFundCreditAction,
  releaseFundAction,
} from '@/server/actions/funds';
import {reviewPartnerFundAction} from '@/server/actions/partner-funds';
import type {FundDashboard} from '@/server/services/funds';
import {cx} from '@/utils/cx';

const ENTRIES_PER_PAGE = [5, 10, 25, 50, 100];

function FundExport({part, accountId, status}: {part: FundReportPart; accountId?: string; status?: string}) {
  const extra = {part, ...(accountId ? {account: accountId} : {}), ...(status ? {status} : {})};
  return <ExportButtons endpoint="/api/reports/funds" extra={extra} keepParams={false} label={`Export: ${FUND_REPORT_PARTS[part]}`} />;
}

async function uploadSupportingDoc(file: File, title: string, organizationId?: string | null): Promise<string | null> {
  const fd = new FormData();
  fd.set('documentType', 'FINANCIAL_STATEMENT');
  fd.set('classification', 'INTERNAL');
  fd.set('title', title || file.name);
  if (organizationId) fd.set('organizationId', organizationId);
  fd.set('file', file);
  const res = await fetch('/api/documents', {method: 'POST', body: fd});
  const json = (await res.json()) as {ok: boolean; data?: {id: string}; error?: string};
  if (!res.ok || !json.ok || !json.data?.id) {
    throw new Error(json.error ?? 'Supporting document upload failed.');
  }
  return json.data.id;
}

const TABS = ['receipts', 'submissions', 'sanctions', 'reconcile'] as const;
type FundTab = (typeof TABS)[number];

export function FundWorkspace({
  data,
  canManage,
}: {
  data: FundDashboard;
  canManage: boolean;
}) {
  const router = useRouter();
  const {run, isPending, error, setError} = useActionRunner();
  const [selectedTab, setSelectedTab] = useUrlChoice<FundTab>('tab', 'receipts', oneOf(TABS));
  const [subFilter, setSubFilter] = useState<'PENDING' | 'APPROVED' | 'RETURNED' | 'ALL'>('PENDING');
  const filteredSubmissions = subFilter === 'ALL' ? data.partnerSubmissions : data.partnerSubmissions.filter((s) => s.status === subFilter);
  const pagedSubmissions = usePagedList(filteredSubmissions, 20);
  const [entriesPerPage, setEntriesPerPage] = useState(10);
  const pagedEntries = usePagedList(data.entries, entriesPerPage);
  const pagedAllocations = usePagedList(data.allocations, 20);
  const pagedReconciliations = usePagedList(data.reconciliations, 20);
  const [reviewModal, setReviewModal] = useState<{
    id: string;
    mode: 'APPROVE' | 'RETURN';
    company: string;
    amount: string;
    transactionDate: string;
    bankReference: string;
    comment: string;
  } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const todayIso = todayIST();

  // Account setup state
  const [accountName, setAccountName] = useState('District CSR Nodal Bank Account');
  const [bankName, setBankName] = useState('');
  const [branchName, setBranchName] = useState('');
  const [masked, setMasked] = useState('');
  const [opening, setOpening] = useState('0');
  const [openingDate, setOpeningDate] = useState(todayIso);

  // Direct company deposit / historical credit state
  const [companyId, setCompanyId] = useState<string>('__custom__');
  const [companyName, setCompanyName] = useState('');
  const [creditType, setCreditType] = useState<'COMPANY_RECEIPT' | 'LEGACY_RECEIPT'>('COMPANY_RECEIPT');
  const [creditAmount, setCreditAmount] = useState('');
  const [creditDate, setCreditDate] = useState(todayIso);
  const [creditRef, setCreditRef] = useState('');
  const [creditNote, setCreditNote] = useState('');
  const [creditFile, setCreditFile] = useState<File | null>(null);

  // End-of-month bank interest state
  const [interestMonth, setInterestMonth] = useState(todayIso.slice(0, 7));
  const [interestAmount, setInterestAmount] = useState('');
  const [interestDate, setInterestDate] = useState(todayIso);
  const [interestRef, setInterestRef] = useState('');
  const [interestFile, setInterestFile] = useState<File | null>(null);

  // Allocation / Sanction state
  const [sourceId, setSourceId] = useState<string>('');
  const [projectId, setProjectId] = useState<string>('');
  const [allocationAmount, setAllocationAmount] = useState('');
  const [allocationRef, setAllocationRef] = useState('');
  const [allocationDate, setAllocationDate] = useState(todayIso);
  const [purpose, setPurpose] = useState('');

  // Release state
  const [allocationId, setAllocationId] = useState<string>('');
  const [releaseAmount, setReleaseAmount] = useState('');
  const [releaseDate, setReleaseDate] = useState(todayIso);
  const [instalment, setInstalment] = useState('1');
  const [paymentRef, setPaymentRef] = useState('');
  const [releaseNote, setReleaseNote] = useState('');

  // Reconciliation state
  const [statementDate, setStatementDate] = useState(todayIso);
  const [statementBalance, setStatementBalance] = useState('');
  const [statementRef, setStatementRef] = useState('');
  const [statementNote, setStatementNote] = useState('');

  const a = data.account;
  const p = data.position;
  /** A frozen ledger is read-only: the forms go away and only Unfreeze stays. */
  const isEditable = canManage && data.accountFreeze === null;

  async function handleAccountCreate() {
    await run(
      () =>
        createFundAccountAction({
          accountName,
          bankName,
          branchName,
          maskedAccountNumber: masked,
          openingBalance: Number(opening),
          openingBalanceDate: openingDate,
        }),
      {onSuccess: () => router.refresh()},
    );
  }

  if (!a || !p) {
    return (
      <div className="flex flex-col gap-5">
        {error ? <AlertBanner tone="danger" title={error} /> : null}
        {canManage ? (
          <SurfaceCard title="Create District CSR Bank Account" subtitle="All direct company deposits, monthly bank interest, and project sanctions flow through this ledger.">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label="Account display name" value={accountName} onChange={setAccountName} isRequired />
              <Input label="Bank name" value={bankName} onChange={setBankName} placeholder="e.g. State Bank of India" isRequired />
              <Input label="Branch name" value={branchName} onChange={setBranchName} placeholder="e.g. Ramgarh Main Branch" />
              <Input label="Masked account number" value={masked} onChange={setMasked} placeholder="XXXX XXXX 1234" />
              <Input label="Opening balance (₹)" type="number" value={opening} onChange={setOpening} isRequired />
              <Input label="Opening balance as on" type="date" value={openingDate} onChange={setOpeningDate} isRequired />
            </div>
            <div className="mt-4">
              <Button
                variant="primary"
                leadingIcon={RiBankLine}
                disabled={isPending || !accountName.trim() || !bankName.trim() || !openingDate}
                onClick={handleAccountCreate}
              >
                {isPending ? 'Initialising…' : 'Create District CSR Ledger'}
              </Button>
            </div>
          </SurfaceCard>
        ) : (
          <EmptyStateCard
            title="District CSR bank account not configured"
            description="The CSR nodal officer adds the account."
          />
        )}
      </div>
    );
  }

  const chosenAllocation = data.allocations.find((x) => x.id === allocationId);
  const selectedCorporateId = companyId === '__custom__' ? null : companyId;
  const resolvedCompanyName =
    selectedCorporateId ? data.corporates.find((c) => c.id === selectedCorporateId)?.name ?? companyName : companyName;

  const busy = isPending || isUploading;

  async function handleDirectCredit() {
    let docId: string | null = null;
    if (creditFile) {
      setIsUploading(true);
      try {
        docId = await uploadSupportingDoc(
          creditFile,
          `${resolvedCompanyName || 'CSR'} remittance proof (${creditDate})`,
          selectedCorporateId,
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Document upload failed.');
        return;
      } finally {
        setIsUploading(false);
      }
    }
    await run(
      () =>
        recordFundCreditAction({
          accountId: a!.id,
          entryType: creditType,
          amount: Number(creditAmount),
          transactionDate: creditDate,
          bankReference: creditRef || null,
          sourceName: resolvedCompanyName,
          organizationId: selectedCorporateId,
          sourceDocumentId: docId,
          narration: creditNote,
        }),
      {
        onSuccess: () => {
          setCompanyName('');
          setCreditAmount('');
          setCreditRef('');
          setCreditNote('');
          setCreditFile(null);
        },
      },
    );
  }

  async function handleInterestCredit() {
    let docId: string | null = null;
    if (interestFile) {
      setIsUploading(true);
      try {
        docId = await uploadSupportingDoc(interestFile, `Bank interest statement (${interestMonth})`);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Document upload failed.');
        return;
      } finally {
        setIsUploading(false);
      }
    }
    await run(
      () =>
        recordFundCreditAction({
          accountId: a!.id,
          entryType: 'INTEREST_CREDIT',
          amount: Number(interestAmount),
          transactionDate: interestDate,
          bankReference: interestRef,
          sourceName: `Bank interest (${interestMonth})`,
          sourceDocumentId: docId,
          narration: `Monthly bank interest credited for ${interestMonth} (statement ref: ${interestRef}).`,
        }),
      {
        onSuccess: () => {
          setInterestAmount('');
          setInterestRef('');
          setInterestFile(null);
        },
      },
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {error ? <AlertBanner tone="danger" title={error} /> : null}

      {data.accounts.length > 1 ? (
        <div className="max-w-md">
          <Select
            label="District CSR bank account"
            selectedKey={a.id}
            onSelectionChange={(k) => router.push(`/dc/funds?account=${encodeURIComponent(String(k))}`)}
          >
            {data.accounts.map((acc) => (
              <SelectItem key={acc.id} id={acc.id}>
                {`${acc.accountName} · ${acc.bankName}`}
              </SelectItem>
            ))}
          </Select>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 border border-border-button-default bg-background-primary-default px-4 py-2.5 text-body-2-regular shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <RiBankLine className="size-4 shrink-0 text-portal-active" aria-hidden="true" />
          <span className="font-semibold text-text-primary">{a.accountName}</span>
          <span className="text-text-tertiary">·</span>
          <span className="text-text-secondary">
            {a.bankName}{a.maskedAccountNumber ? ` (${a.maskedAccountNumber})` : ''}
          </span>
        </div>
        <span className="font-mono text-caption-1-medium text-text-secondary tabular-nums">
          Opening {formatINR(p.openingBalance)} ({formatDate(a.openingBalanceDate)})
        </span>
        {canManage ? <FundAccountActions account={a} isFrozen={!isEditable} /> : null}
      </div>
      {data.accountFreeze ? <FrozenBanner info={data.accountFreeze} /> : null}

      {/* Top 4 core fund availability tiles */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile
          label="Total Fund Remaining (Available)"
          value={formatINRCompact(p.availableForAllocation)}
          definition="Free for new projects"
        />
        <KpiTile
          label="Cumulative Funds Received"
          value={formatINRCompact(p.cumulativeReceived)}
          definition={`Direct ${formatINRCompact(p.companyReceipts)} + Interest ${formatINRCompact(p.interestCredits)}${p.taxDeducted > 0 ? ` − Tax ${formatINRCompact(p.taxDeducted)}` : ''}`}
        />
        <KpiTile
          label="Sanctioned / Allocated"
          value={formatINRCompact(p.totalAllocated)}
          definition={`Released ${formatINRCompact(p.totalReleased)} · Unreleased ${formatINRCompact(p.reserved)}`}
        />
        <KpiTile
          label="Current Bank Ledger Balance"
          value={formatINRCompact(p.bankBalance)}
          definition={`Opening balance + credits − ${p.taxDeducted > 0 ? 'bank tax − ' : ''}project releases`}
        />
      </div>

      {isEditable && data.pendingPartnerSubmissionsCount > 0 && selectedTab !== 'submissions' ? (
        <AlertBanner
          tone="warning"
          title={`${data.pendingPartnerSubmissionsCount} CSR partner fund remittance(s) awaiting Nodal approval`}
          description="Verify the UTR / bank advice submitted by CSR companies to credit their funds into the District CSR Passbook."
          action={
            <Button size="small" variant="primary" onClick={() => setSelectedTab('submissions')}>
              Review Partner Approvals
            </Button>
          }
        />
      ) : null}

      {canManage ? (
        <Tabs
          selectedKey={isEditable ? selectedTab : 'submissions'}
          onSelectionChange={(k) => setSelectedTab(String(k) as 'receipts' | 'submissions' | 'sanctions' | 'reconcile')}
        >
          <TabList
            aria-label="District CSR Fund Actions"
            className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {isEditable ? <Tab id="receipts">Deposits, Interest & Tax</Tab> : null}
            <Tab
              id="submissions"
              count={data.pendingPartnerSubmissionsCount > 0 ? `${data.pendingPartnerSubmissionsCount} pending` : data.partnerSubmissions.length}
            >
              Partner Fund Approvals
            </Tab>
            {isEditable ? <Tab id="sanctions">Sanction & Release</Tab> : null}
            {isEditable ? <Tab id="reconcile">Bank Reconciliation</Tab> : null}
          </TabList>

          <TabPanel id="receipts">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <SurfaceCard
                id="direct-deposit"
                title="Add Direct CSR Company Deposit"
                subtitle="Record CSR funds received directly into the district bank account (separate from project MoUs)."
              >
                <div className="flex flex-col gap-3">
                  <Select
                    label="Receipt category"
                    selectedKey={creditType}
                    onSelectionChange={(k) => setCreditType(String(k) as 'COMPANY_RECEIPT' | 'LEGACY_RECEIPT')}
                  >
                    <SelectItem id="COMPANY_RECEIPT">Direct Corporate Contribution (Current)</SelectItem>
                    <SelectItem id="LEGACY_RECEIPT">Prior-Year / Legacy Fund Receipt</SelectItem>
                  </Select>
                  <Select
                    label="Registered corporate (optional)"
                    selectedKey={companyId}
                    onSelectionChange={(k) => setCompanyId(String(k))}
                  >
                    <SelectItem id="__custom__">Enter company / source name manually</SelectItem>
                    {data.corporates.map((c) => (
                      <SelectItem key={c.id} id={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </Select>
                  {companyId === '__custom__' ? (
                    <Input label="Company / depositor name" value={companyName} onChange={setCompanyName} placeholder="e.g. Central Coalfields / Tata Steel" isRequired />
                  ) : null}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Input label="Amount credited (₹)" type="number" value={creditAmount} onChange={setCreditAmount} isRequired />
                    <Input label="Bank credit date" type="date" value={creditDate} onChange={setCreditDate} isRequired />
                  </div>
                  <Input label="UTR / RTGS / Cheque reference" value={creditRef} onChange={setCreditRef} placeholder="e.g. UTR89451234" />
                  <Textarea label="Remittance / purpose details" value={creditNote} onChange={setCreditNote} rows={2} isRequired />
                  <div className="flex flex-col gap-1.5">
                    <label className="text-body-2-medium text-text-primary" htmlFor="direct-credit-doc">
                      Supporting bank advice / CSR letter (PDF or image, optional)
                    </label>
                    <input
                      id="direct-credit-doc"
                      type="file"
                      accept=".pdf,image/*"
                      onChange={(e) => setCreditFile(e.target.files?.[0] ?? null)}
                      className="block w-full rounded-none border border-border-button-default bg-background-secondary-default px-3 py-2 text-body-2-regular text-text-primary file:me-3 file:rounded-none file:border-0 file:bg-background-primary-default file:px-3 file:py-1 file:text-caption-1-semibold file:text-text-primary"
                    />
                  </div>
                  <Button
                    variant="primary"
                    leadingIcon={RiAddCircleLine}
                    disabled={busy || !resolvedCompanyName.trim() || !creditAmount || Number(creditAmount) <= 0 || !creditDate || !creditNote.trim()}
                    onClick={handleDirectCredit}
                  >
                    {isUploading ? 'Uploading proof…' : isPending ? 'Posting…' : 'Credit to District CSR Fund'}
                  </Button>
                </div>
              </SurfaceCard>

              <div className="flex min-w-0 flex-col gap-5">
              <SurfaceCard
                id="bank-interest"
                title="Add End-of-Month Bank Interest"
                subtitle="Keep portal balance synced with monthly bank interest credited in the passbook."
              >
                <div className="flex flex-col gap-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Input label="Interest month (YYYY-MM)" type="month" value={interestMonth} onChange={setInterestMonth} isRequired />
                    <Input label="Interest amount credited (₹)" type="number" value={interestAmount} onChange={setInterestAmount} isRequired />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Input label="Passbook credit date" type="date" value={interestDate} onChange={setInterestDate} isRequired />
                    <Input label="Bank statement / credit ref" value={interestRef} onChange={setInterestRef} placeholder="e.g. INT-NOV-2026" isRequired />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-body-2-medium text-text-primary" htmlFor="interest-doc">
                      Monthly bank statement / passbook extract (PDF or image, optional)
                    </label>
                    <input
                      id="interest-doc"
                      type="file"
                      accept=".pdf,image/*"
                      onChange={(e) => setInterestFile(e.target.files?.[0] ?? null)}
                      className="block w-full rounded-none border border-border-button-default bg-background-secondary-default px-3 py-2 text-body-2-regular text-text-primary file:me-3 file:rounded-none file:border-0 file:bg-background-primary-default file:px-3 file:py-1 file:text-caption-1-semibold file:text-text-primary"
                    />
                  </div>
                  <AlertBanner
                    tone="info"
                    title="Syncs Total Fund Remaining immediately"
                    description="Credited bank interest becomes available for new administrative sanctions and updates bank reconciliation balance."
                  />
                  <Button
                    variant="primary"
                    leadingIcon={RiPercentLine}
                    disabled={busy || !interestAmount || Number(interestAmount) <= 0 || !interestDate || !interestRef.trim()}
                    onClick={handleInterestCredit}
                  >
                    {isUploading ? 'Uploading statement…' : isPending ? 'Syncing interest…' : 'Add Monthly Bank Interest'}
                  </Button>
                </div>
              </SurfaceCard>
              <BankTaxCard accountId={a.id} bankBalance={p.bankBalance} />
              </div>
            </div>
          </TabPanel>

          <TabPanel id="sanctions">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <SurfaceCard title="Sanction / Allocate Funds to Project" subtitle="Ear-mark available receipt or interest balance against an approved project.">
                {data.sources.length === 0 || data.projects.length === 0 ? (
                  <AlertBanner
                    tone="info"
                    title={data.sources.length === 0 ? 'No unallocated fund balance available' : 'No approved projects available for sanction'}
                    description={
                      data.sources.length === 0
                        ? 'Post a direct corporate deposit or bank interest credit first under Deposits, Interest & Tax.'
                        : 'Projects must reach Approved for Listing or later before funds can be sanctioned.'
                    }
                  />
                ) : (
                <div className="flex flex-col gap-3">
                  <Select label="Source receipt / interest credit" selectedKey={sourceId} onSelectionChange={(k) => setSourceId(String(k))}>
                    {data.sources.map((s) => (
                      <SelectItem key={s.id} id={s.id}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </Select>
                  <Select label="Sanctioned / approved project" selectedKey={projectId} onSelectionChange={(k) => setProjectId(String(k))}>
                    {data.projects.map((pr) => (
                      <SelectItem key={pr.id} id={pr.id}>
                        {`${pr.reference} · ${pr.title}`}
                      </SelectItem>
                    ))}
                  </Select>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Input label="Allocation amount (₹)" type="number" value={allocationAmount} onChange={setAllocationAmount} isRequired />
                    <Input label="Sanction / order date" type="date" value={allocationDate} onChange={setAllocationDate} isRequired />
                  </div>
                  <Input label="Administrative sanction order no." value={allocationRef} onChange={setAllocationRef} isRequired />
                  <Textarea label="Purpose / sanction remarks" value={purpose} onChange={setPurpose} rows={2} isRequired />
                  <Button
                    variant="primary"
                    leadingIcon={RiCheckboxCircleLine}
                    disabled={isPending || !sourceId || !projectId || !allocationAmount || Number(allocationAmount) <= 0 || !allocationRef.trim() || !allocationDate || !purpose.trim()}
                    onClick={() =>
                      run(
                        () =>
                          allocateFundAction({
                            accountId: a.id,
                            sourceEntryId: sourceId,
                            projectId,
                            amount: Number(allocationAmount),
                            allocationReference: allocationRef,
                            allocationDate,
                            purpose,
                          }),
                        {
                          onSuccess: () => {
                            setAllocationAmount('');
                            setAllocationRef('');
                            setPurpose('');
                          },
                        },
                      )
                    }
                  >
                    Record Fund Sanction
                  </Button>
                </div>
                )}
              </SurfaceCard>

              <SurfaceCard title="Release Project Instalment" subtitle="Post an actual cash release against an active project sanction.">
                {data.allocations.filter((x) => x.status === 'ACTIVE' && x.remaining > 0).length === 0 ? (
                  <AlertBanner
                    tone="info"
                    title="No active sanctions with unreleased balance"
                    description="Create a project sanction allocation first to release project instalments."
                  />
                ) : (
                <div className="flex flex-col gap-3">
                  <Select label="Project sanction allocation" selectedKey={allocationId} onSelectionChange={(k) => setAllocationId(String(k))}>
                    {data.allocations
                      .filter((x) => x.status === 'ACTIVE' && x.remaining > 0)
                      .map((x) => (
                        <SelectItem key={x.id} id={x.id}>
                          {`${x.projectReference} · ₹${x.remaining.toLocaleString('en-IN')} unreleased`}
                        </SelectItem>
                      ))}
                  </Select>
                  {chosenAllocation ? (
                    <span className="text-caption-1-medium text-accent-600">
                      Remaining unreleased balance: {formatINR(chosenAllocation.remaining)}
                    </span>
                  ) : null}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Input label="Instalment #" type="number" value={instalment} onChange={setInstalment} isRequired />
                    <Input label="Amount released (₹)" type="number" value={releaseAmount} onChange={setReleaseAmount} isRequired />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Input label="Payment date" type="date" value={releaseDate} onChange={setReleaseDate} isRequired />
                    <Input label="UTR / treasury voucher ref" value={paymentRef} onChange={setPaymentRef} isRequired />
                  </div>
                  <Textarea label="Release remarks" value={releaseNote} onChange={setReleaseNote} rows={2} />
                  <Button
                    variant="primary"
                    leadingIcon={RiUploadCloud2Line}
                    disabled={isPending || !allocationId || !releaseAmount || Number(releaseAmount) <= 0 || !releaseDate || !paymentRef.trim()}
                    onClick={() =>
                      run(
                        () =>
                          releaseFundAction({
                            accountId: a.id,
                            allocationId,
                            amount: Number(releaseAmount),
                            releaseDate,
                            instalmentNumber: Number(instalment),
                            paymentReference: paymentRef,
                            remarks: releaseNote,
                          }),
                        {
                          onSuccess: () => {
                            setReleaseAmount('');
                            setPaymentRef('');
                            setReleaseNote('');
                            setAllocationId('');
                          },
                        },
                      )
                    }
                  >
                    Record Instalment Release
                  </Button>
                </div>
                )}
              </SurfaceCard>
            </div>
          </TabPanel>

          <TabPanel id="reconcile">
            <SurfaceCard title="Reconcile Bank Passbook Closing Balance" subtitle="Match portal ledger balance against the monthly bank passbook closing figure.">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Input label="Statement closing date" type="date" value={statementDate} onChange={setStatementDate} isRequired />
                <Input label="Statement closing balance (₹)" type="number" value={statementBalance} onChange={setStatementBalance} isRequired />
                <Input label="Bank statement reference" value={statementRef} onChange={setStatementRef} placeholder="e.g. SBI-DEC-2026" />
              </div>
              <div className="mt-3">
                <Textarea label="Reconciliation notes" value={statementNote} onChange={setStatementNote} rows={2} />
              </div>
              <div className="mt-4">
                <Button
                  variant="primary"
                  disabled={isPending || !statementDate || statementBalance === ''}
                  onClick={() =>
                    run(
                      () =>
                        reconcileFundAction({
                          accountId: a.id,
                          statementDate,
                          statementClosingBalance: Number(statementBalance),
                          statementReference: statementRef || null,
                          notes: statementNote || null,
                        }),
                      {
                        onSuccess: () => {
                          setStatementBalance('');
                          setStatementRef('');
                          setStatementNote('');
                        },
                      },
                    )
                  }
                >
                  Save Bank Reconciliation
                </Button>
              </div>
            </SurfaceCard>
          </TabPanel>

          <TabPanel id="submissions">
            <SurfaceCard
              title="CSR Partner Fund Remittance Approvals"
              subtitle="Verify bank transfer proofs logged by registered CSR companies (PVUNL, CCL, Dayal Steels, etc.). Approving automatically credits the District CSR Bank Ledger."
              action={
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      {id: 'PENDING', label: `Pending (${data.partnerSubmissions.filter((s) => s.status === 'PENDING').length})`},
                      {id: 'APPROVED', label: `Approved (${data.partnerSubmissions.filter((s) => s.status === 'APPROVED').length})`},
                      {id: 'RETURNED', label: `Returned (${data.partnerSubmissions.filter((s) => s.status === 'RETURNED').length})`},
                      {id: 'ALL', label: `All (${data.partnerSubmissions.length})`},
                    ] as const
                  ).map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setSubFilter(pill.id)}
                      className={cx(
                        'cursor-pointer border px-2.5 py-1 text-caption-1-semibold transition-colors',
                        subFilter === pill.id
                          ? 'border-portal-active bg-portal-active text-portal-navy-foreground'
                          : 'border-border-button-default bg-background-secondary-default text-text-secondary hover:border-portal-active hover:text-text-primary',
                      )}
                    >
                      {pill.label}
                    </button>
                  ))}
                  {filteredSubmissions.length > 0 ? <FundExport part="submissions" status={subFilter === 'ALL' ? undefined : subFilter} /> : null}
                </div>
              }
            >
              {(() => {
                const rows =
                  subFilter === 'ALL' ? data.partnerSubmissions : data.partnerSubmissions.filter((s) => s.status === subFilter);
                if (rows.length === 0) {
                  return (
                    <EmptyStateCard
                      title={subFilter === 'PENDING' ? 'No pending partner remittances' : 'No matching partner fund submissions'}
                      description="When CSR partners declare funds sent from their /corporate/funds workspace, they appear here for Nodal approval."
                    />
                  );
                }
                return (
                  <>
                  <SimpleTable
                    ariaLabel="Partner CSR fund submissions"
                    headers={['CSR Company & Date', 'Amount Sent', 'UTR & Mode', 'Allocation Target & Narration', 'Proof', 'Status / Decision']}
                  >
                    {pagedSubmissions.items.map((s) => {
                      const tone =
                        s.status === 'APPROVED'
                          ? 'success'
                          : s.status === 'PENDING'
                            ? 'warning'
                            : s.status === 'RETURNED'
                              ? 'danger'
                              : 'neutral';
                      return (
                        <SimpleRow key={s.id}>
                          <SimpleCell>
                            <div className="font-medium text-text-primary">{s.organizationDisplayName ?? s.organizationName}</div>
                            <div className="text-caption-1-regular text-text-tertiary">
                              {formatDate(s.transactionDate)} {s.financialYear ? `· FY ${s.financialYear}` : ''}
                            </div>
                            <div className="text-caption-1-regular text-text-tertiary">By {s.submittedByName}</div>
                          </SimpleCell>
                          <SimpleCell>
                            <span className="font-mono font-semibold text-portal-kpi-accent tabular-nums">
                              {formatINR(Number(s.amount))}
                            </span>
                          </SimpleCell>
                          <SimpleCell>
                            <code className="font-mono text-caption-1-semibold text-text-primary" dir="ltr">
                              {s.bankReference}
                            </code>
                            <div className="text-caption-1-regular text-text-tertiary">
                              {s.paymentMode}
                              {s.remitterBank ? ` · ${s.remitterBank}` : ''}
                            </div>
                          </SimpleCell>
                          <SimpleCell>
                            <div className="text-body-2-medium text-text-primary">
                              {s.projectReference ? `${s.projectReference} · ${s.projectTitle}` : 'District CSR General Pool'}
                            </div>
                            <p className="mt-0.5 text-caption-1-regular text-text-secondary">{s.narration}</p>
                          </SimpleCell>
                          <SimpleCell>
                            {s.sourceDocumentId ? (
                              <a
                                href={`/api/documents/${s.sourceDocumentId}`}
                                className="inline-flex items-center gap-1 text-caption-1-medium text-portal-active hover:underline"
                              >
                                <RiDownloadLine className="size-3.5 shrink-0" aria-hidden="true" />
                                <span>{s.documentFileName ?? 'Proof'}</span>
                              </a>
                            ) : (
                              <span className="text-caption-1-regular text-text-tertiary">—</span>
                            )}
                          </SimpleCell>
                          <SimpleCell>
                            {s.status === 'PENDING' ? (
                              <div className="flex flex-wrap gap-1.5">
                                <Button
                                  size="small"
                                  variant="primary"
                                  leadingIcon={RiCheckLine}
                                  disabled={isPending || !isEditable}
                                  onClick={() =>
                                    setReviewModal({
                                      id: s.id,
                                      mode: 'APPROVE',
                                      company: s.organizationDisplayName ?? s.organizationName,
                                      amount: String(Number(s.amount)),
                                      transactionDate: s.transactionDate,
                                      bankReference: s.bankReference,
                                      comment: '',
                                    })
                                  }
                                >
                                  Approve &amp; Credit
                                </Button>
                                <Button
                                  size="small"
                                  variant="secondary"
                                  leadingIcon={RiCloseLine}
                                  disabled={isPending}
                                  onClick={() =>
                                    setReviewModal({
                                      id: s.id,
                                      mode: 'RETURN',
                                      company: s.organizationDisplayName ?? s.organizationName,
                                      amount: String(Number(s.amount)),
                                      transactionDate: s.transactionDate,
                                      bankReference: s.bankReference,
                                      comment: '',
                                    })
                                  }
                                >
                                  Return
                                </Button>
                              </div>
                            ) : (
                              <div className="flex flex-col gap-1">
                                <ToneChip tone={tone} label={s.status} />
                                {s.reviewComment ? (
                                  <span className="text-caption-1-regular text-text-secondary">
                                    {s.reviewedByName ? `${s.reviewedByName}: ` : ''}
                                    {s.reviewComment}
                                  </span>
                                ) : null}
                              </div>
                            )}
                          </SimpleCell>
                        </SimpleRow>
                      );
                    })}
                  </SimpleTable>
                  <ListPagination
                    page={pagedSubmissions.page}
                    totalPages={pagedSubmissions.totalPages}
                    total={pagedSubmissions.total}
                    pageSize={pagedSubmissions.pageSize}
                    onChange={pagedSubmissions.setPage}
                  />
                  </>
                );
              })()}
            </SurfaceCard>
          </TabPanel>
        </Tabs>
      ) : null}

      <Modal isOpen={Boolean(reviewModal)} onOpenChange={(open) => !open && setReviewModal(null)} size="md" isDismissable>
        {reviewModal ? (
          <>
            <ModalHeader
              title={
                reviewModal.mode === 'APPROVE'
                  ? `Approve & Credit Fund · ${reviewModal.company}`
                  : `Return Fund Remittance · ${reviewModal.company}`
              }
              description={
                reviewModal.mode === 'APPROVE'
                  ? 'Confirm verified bank deposit details. Approving credits this amount into the active District CSR Passbook immediately.'
                  : 'Explain what UTR, amount, or supporting bank receipt must be corrected by the CSR partner.'
              }
            />
            <ModalBody className="flex flex-col gap-3">
              {reviewModal.mode === 'APPROVE' ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input
                    label="Verified Credit Amount (₹)"
                    type="number"
                    value={reviewModal.amount}
                    onChange={(v) => setReviewModal((m) => (m ? {...m, amount: v} : null))}
                    isRequired
                  />
                  <Input
                    label="Passbook Credit Date"
                    type="date"
                    value={reviewModal.transactionDate}
                    onChange={(v) => setReviewModal((m) => (m ? {...m, transactionDate: v} : null))}
                    isRequired
                  />
                  <div className="sm:col-span-2">
                    <Input
                      label="Verified UTR / Bank Reference"
                      value={reviewModal.bankReference}
                      onChange={(v) => setReviewModal((m) => (m ? {...m, bankReference: v} : null))}
                      isRequired
                    />
                  </div>
                </div>
              ) : null}
              <Textarea
                label={reviewModal.mode === 'APPROVE' ? 'Approval notes (optional)' : 'Clarification / Return Reason'}
                value={reviewModal.comment}
                onChange={(v) => setReviewModal((m) => (m ? {...m, comment: v} : null))}
                rows={3}
                isRequired={reviewModal.mode === 'RETURN'}
              />
            </ModalBody>
            <ModalFooter>
              <Button variant="ghost" onClick={() => setReviewModal(null)}>
                Cancel
              </Button>
              <Button
                variant={reviewModal.mode === 'APPROVE' ? 'primary' : 'danger'}
                disabled={
                  isPending ||
                  (reviewModal.mode === 'APPROVE'
                    ? !(Number(reviewModal.amount) > 0) || !reviewModal.transactionDate || !reviewModal.bankReference.trim()
                    : !reviewModal.comment.trim())
                }
                onClick={() => {
                  const target = reviewModal;
                  void run(
                    () =>
                      reviewPartnerFundAction({
                        submissionId: target.id,
                        decision: target.mode,
                        amount: target.mode === 'APPROVE' ? Number(target.amount) : null,
                        transactionDate: target.mode === 'APPROVE' ? target.transactionDate : null,
                        bankReference: target.mode === 'APPROVE' ? target.bankReference : null,
                        comment: target.comment || null,
                      }),
                    {
                      onSuccess: () => {
                        setReviewModal(null);
                        router.refresh();
                      },
                    },
                  );
                }}
              >
                {isPending
                  ? 'Saving…'
                  : reviewModal.mode === 'APPROVE'
                    ? 'Approve & Credit District Fund'
                    : 'Return to CSR Partner'}
              </Button>
            </ModalFooter>
          </>
        ) : null}
      </Modal>

      {/* Ledger History & Allocations Register */}
      <div id="ledger-entries" className="flex flex-col gap-5">
        <SurfaceCard title="District CSR Bank Ledger Entries" subtitle="Deposits, bank interest, bank tax and project releases." action={data.entries.length > 0 ? <FundExport part="ledger" accountId={data.account?.id} /> : null}>
          {data.entries.length === 0 ? (
            <EmptyStateCard title="No ledger transactions yet" description="Post a direct corporate deposit or bank interest credit above to begin tracking." />
          ) : (
            <SimpleTable ariaLabel="Fund ledger transactions" headers={['Date', 'Type', 'Source / Narration', 'Reference', 'Document', 'Amount', ...(isEditable ? ['Actions'] : [])]}>
              {pagedEntries.items.map((e) => (
                <SimpleRow key={e.id}>
                  <SimpleCell>{formatDate(e.transactionDate)}</SimpleCell>
                  <SimpleCell>
                    <ToneChip
                      tone={e.direction === 'DEBIT' ? 'warning' : e.entryType === 'INTEREST_CREDIT' ? 'success' : 'info'}
                      label={ENTRY_TYPE_LABEL[e.entryType] ?? e.entryType}
                    />
                    {e.isFrozen ? <FrozenChip /> : null}
                  </SimpleCell>
                  <SimpleCell>
                    <div className="font-medium text-text-primary">{e.sourceName ?? e.organizationName ?? '—'}</div>
                    <div className="text-caption-1-regular text-text-secondary">{e.narration}</div>
                  </SimpleCell>
                  <SimpleCell>
                    <code className="font-mono text-caption-1-regular text-text-secondary" dir="ltr">
                      {e.bankReference ?? '—'}
                    </code>
                  </SimpleCell>
                  <SimpleCell>
                    {e.sourceDocumentId ? (
                      <a
                        href={`/api/documents/${e.sourceDocumentId}`}
                        className="inline-flex items-center gap-1 text-caption-1-medium text-accent-600 hover:underline"
                      >
                        <RiDownloadLine className="size-3.5" aria-hidden="true" />
                        <span>View file</span>
                      </a>
                    ) : (
                      <span className="text-caption-1-regular text-text-tertiary">—</span>
                    )}
                  </SimpleCell>
                  <SimpleCell align="end">
                    <span className="font-semibold tabular-nums text-text-primary">
                      {e.direction === 'DEBIT' ? '−' : '+'}
                      {formatINR(Number(e.amount))}
                    </span>
                  </SimpleCell>
                  {isEditable ? (
                    <SimpleCell>
                      <FundEntryActions entry={e} companies={data.corporates} isLedgerFrozen={false} isCompact />
                    </SimpleCell>
                  ) : null}
                </SimpleRow>
              ))}
            </SimpleTable>
          )}
          <ListPagination
            page={pagedEntries.page}
            totalPages={pagedEntries.totalPages}
            total={pagedEntries.total}
            pageSize={pagedEntries.pageSize}
            onChange={pagedEntries.setPage}
            sizes={{options: ENTRIES_PER_PAGE, onChange: setEntriesPerPage}}
          />
        </SurfaceCard>

        {data.allocations.length > 0 ? (
          <SurfaceCard title="Project Sanction Allocations" subtitle="Tracked against money received." action={<FundExport part="sanctions" accountId={data.account?.id} />}>
            <SimpleTable ariaLabel="Project fund allocations" headers={['Project', 'Order Ref', 'Source', 'Sanctioned', 'Released', 'Remaining', ...(isEditable ? ['Actions'] : [])]}>
              {pagedAllocations.items.map((al) => (
                <SimpleRow key={al.id}>
                  <SimpleCell>
                    <div className="font-medium text-text-primary">{al.projectTitle}</div>
                    <div className="text-caption-1-regular text-text-tertiary">{al.projectReference}</div>
                  </SimpleCell>
                  <SimpleCell>
                    <div className="flex items-center gap-1 text-caption-1-medium text-text-secondary">
                      <RiFileTextLine className="size-3.5" aria-hidden="true" />
                      <span>{al.allocationReference}</span>
                    </div>
                    <div className="text-caption-1-regular text-text-tertiary">{formatDate(al.allocationDate)}</div>
                  </SimpleCell>
                  <SimpleCell>{al.companyName ?? al.sourceName ?? 'District Fund'}</SimpleCell>
                  <SimpleCell align="end">{formatINR(Number(al.amount))}</SimpleCell>
                  <SimpleCell align="end">{formatINR(al.released)}</SimpleCell>
                  <SimpleCell align="end">{formatINR(al.remaining)}</SimpleCell>
                  {isEditable ? <SimpleCell>{al.released === 0 ? <SanctionDeleteButton id={al.id} reference={al.allocationReference} /> : null}</SimpleCell> : null}
                </SimpleRow>
              ))}
            </SimpleTable>
            <ListPagination
              page={pagedAllocations.page}
              totalPages={pagedAllocations.totalPages}
              total={pagedAllocations.total}
              pageSize={pagedAllocations.pageSize}
              onChange={pagedAllocations.setPage}
            />
          </SurfaceCard>
        ) : null}

        {data.reconciliations.length > 0 ? (
          <SurfaceCard title="Bank Passbook Reconciliations" action={<FundExport part="reconciliations" accountId={data.account?.id} />}>
            <SimpleTable ariaLabel="Bank reconciliations" headers={['Statement Date', 'Reference', 'Statement Balance', 'Ledger Balance', 'Variance']}>
              {pagedReconciliations.items.map((rec) => (
                <SimpleRow key={rec.id}>
                  <SimpleCell>{formatDate(rec.statementDate)}</SimpleCell>
                  <SimpleCell>{rec.statementReference ?? '—'}</SimpleCell>
                  <SimpleCell align="end">{formatINR(Number(rec.statementClosingBalance))}</SimpleCell>
                  <SimpleCell align="end">{formatINR(Number(rec.ledgerBalance))}</SimpleCell>
                  <SimpleCell align="end">
                    <ToneChip
                      tone={Number(rec.variance) === 0 ? 'success' : 'warning'}
                      label={formatINR(Number(rec.variance))}
                    />
                  </SimpleCell>
                </SimpleRow>
              ))}
            </SimpleTable>
            <ListPagination
              page={pagedReconciliations.page}
              totalPages={pagedReconciliations.totalPages}
              total={pagedReconciliations.total}
              pageSize={pagedReconciliations.pageSize}
              onChange={pagedReconciliations.setPage}
            />
          </SurfaceCard>
        ) : null}
      </div>
    </div>
  );
}
