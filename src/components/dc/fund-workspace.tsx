'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {
  RiAddCircleLine,
  RiBankLine,
  RiCheckboxCircleLine,
  RiDownloadLine,
  RiFileTextLine,
  RiPercentLine,
  RiUploadCloud2Line,
} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Select, SelectItem} from '@/components/base/select/select';
import {Tab, TabList, TabPanel, Tabs} from '@/components/base/tabs/tabs';
import {Textarea} from '@/components/base/textarea/textarea';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {AlertBanner, EmptyStateCard, KpiTile, SurfaceCard, ToneChip} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {formatDate, formatINR, formatINRCompact} from '@/lib/format';
import {
  allocateFundAction,
  createFundAccountAction,
  reconcileFundAction,
  recordFundCreditAction,
  releaseFundAction,
} from '@/server/actions/funds';
import type {FundDashboard} from '@/server/services/funds';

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

const ENTRY_TYPE_LABEL: Record<string, string> = {
  COMPANY_RECEIPT: 'Direct CSR deposit',
  INTEREST_CREDIT: 'Monthly bank interest',
  LEGACY_RECEIPT: 'Prior-year corpus receipt',
  OTHER_RECEIPT: 'Other receipt',
  PROJECT_RELEASE: 'Project release',
  REVERSAL: 'Reversal',
};

export function FundWorkspace({
  data,
  canManage,
  initialTab = 'receipts',
}: {
  data: FundDashboard;
  canManage: boolean;
  initialTab?: 'receipts' | 'sanctions' | 'reconcile';
}) {
  const router = useRouter();
  const {run, isPending, error, setError} = useActionRunner();
  const [selectedTab, setSelectedTab] = useState<'receipts' | 'sanctions' | 'reconcile'>(initialTab);
  const [prevInitialTab, setPrevInitialTab] = useState(initialTab);
  if (prevInitialTab !== initialTab) {
    setPrevInitialTab(initialTab);
    setSelectedTab(initialTab);
  }
  const [isUploading, setIsUploading] = useState(false);
  const todayIso = new Date().toISOString().slice(0, 10);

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
        <AlertBanner
          tone="info"
          title="Initialise the District CSR Bank Ledger"
          description="Set the district CSR bank account details and opening balance (can be ₹0 if starting fresh or the verified bank passbook balance from prior years)."
        />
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
            description="An authorised district fund manager (DC Sir or CSR Nodal Officer) must initialise the account first."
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
      </div>

      {/* Top 4 core fund availability tiles */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile
          label="Total Fund Remaining (Available)"
          value={formatINRCompact(p.availableForAllocation)}
          definition="Balance available for new DC sanctions"
        />
        <KpiTile
          label="Cumulative Funds Received"
          value={formatINRCompact(p.cumulativeReceived)}
          definition={`Direct ${formatINRCompact(p.companyReceipts)} + Interest ${formatINRCompact(p.interestCredits)}`}
        />
        <KpiTile
          label="Sanctioned / Allocated"
          value={formatINRCompact(p.totalAllocated)}
          definition={`Released ${formatINRCompact(p.totalReleased)} · Unreleased ${formatINRCompact(p.reserved)}`}
        />
        <KpiTile
          label="Current Bank Ledger Balance"
          value={formatINRCompact(p.bankBalance)}
          definition="Opening balance + credits − project releases"
        />
      </div>

      {canManage ? (
        <Tabs
          selectedKey={selectedTab}
          onSelectionChange={(k) => setSelectedTab(String(k) as 'receipts' | 'sanctions' | 'reconcile')}
        >
          <TabList
            aria-label="District CSR Fund Actions"
            className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <Tab id="receipts">Direct Fund & Bank Interest</Tab>
            <Tab id="sanctions">Sanction & Release</Tab>
            <Tab id="reconcile">Bank Reconciliation</Tab>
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
                        ? 'Post a direct corporate deposit or bank interest credit first under Direct Fund & Bank Interest.'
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
        </Tabs>
      ) : null}

      {/* Ledger History & Allocations Register */}
      <div id="ledger-entries" className="flex flex-col gap-5">
        <SurfaceCard title="District CSR Bank Ledger Entries" subtitle="Dated deposits, monthly interest credits, legacy opening receipts, and project releases.">
          {data.entries.length === 0 ? (
            <EmptyStateCard title="No ledger transactions yet" description="Post a direct corporate deposit or bank interest credit above to begin tracking." />
          ) : (
            <SimpleTable ariaLabel="Fund ledger transactions" headers={['Date', 'Type', 'Source / Narration', 'Reference', 'Document', 'Amount']}>
              {data.entries.map((e) => (
                <SimpleRow key={e.id}>
                  <SimpleCell>{formatDate(e.transactionDate)}</SimpleCell>
                  <SimpleCell>
                    <ToneChip
                      tone={e.direction === 'DEBIT' ? 'warning' : e.entryType === 'INTEREST_CREDIT' ? 'success' : 'info'}
                      label={ENTRY_TYPE_LABEL[e.entryType] ?? e.entryType}
                    />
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
                </SimpleRow>
              ))}
            </SimpleTable>
          )}
        </SurfaceCard>

        {data.allocations.length > 0 ? (
          <SurfaceCard title="Project Sanction Allocations" subtitle="Tracked strictly against real district cash receipts.">
            <SimpleTable ariaLabel="Project fund allocations" headers={['Project', 'Order Ref', 'Source', 'Sanctioned', 'Released', 'Remaining']}>
              {data.allocations.map((al) => (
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
                </SimpleRow>
              ))}
            </SimpleTable>
          </SurfaceCard>
        ) : null}

        {data.reconciliations.length > 0 ? (
          <SurfaceCard title="Bank Passbook Reconciliations">
            <SimpleTable ariaLabel="Bank reconciliations" headers={['Statement Date', 'Reference', 'Statement Balance', 'Ledger Balance', 'Variance']}>
              {data.reconciliations.map((rec) => (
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
          </SurfaceCard>
        ) : null}
      </div>
    </div>
  );
}
