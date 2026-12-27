'use client';

import {useRef, useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {
  RiAddCircleLine,
  RiBankLine,
  RiCloseCircleLine,
  RiDownloadLine,
  RiEditLine,
  RiUploadCloud2Line,
} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Select, SelectItem} from '@/components/base/select/select';
import {Tab, TabList, TabPanel, Tabs} from '@/components/base/tabs/tabs';
import {Textarea} from '@/components/base/textarea/textarea';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {AlertBanner, EmptyStateCard, KpiTile, SurfaceCard, ToneChip} from '@/components/ui/common';
import {ListPagination, usePagedList} from '@/components/ui/list-pagination';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {formatDate, formatINR, formatINRCompact} from '@/lib/format';
import {
  submitPartnerFundAction,
  updatePartnerFundAction,
  withdrawPartnerFundAction,
} from '@/server/actions/partner-funds';
import type {PaymentMode} from '@/server/db/schema';
import type {PartnerFundWorkspaceData} from '@/server/services/partner-funds';

const PAYMENT_MODE_LABELS: Record<PaymentMode, string> = {
  RTGS_NEFT: 'RTGS / NEFT',
  IMPS: 'IMPS Transfer',
  CHEQUE: 'Cheque',
  DD: 'Demand Draft',
  DIRECT_ESCROW: 'Direct Project / Escrow',
};

const STATUS_META: Record<string, {label: string; tone: 'info' | 'success' | 'warning' | 'neutral' | 'danger'}> = {
  PENDING: {label: 'Pending Nodal Approval', tone: 'warning'},
  APPROVED: {label: 'Approved & Credited', tone: 'success'},
  RETURNED: {label: 'Returned — Edit & Resubmit', tone: 'danger'},
  WITHDRAWN: {label: 'Withdrawn', tone: 'neutral'},
};

async function uploadTransferProof(file: File, title: string, organizationId: string): Promise<string> {
  const fd = new FormData();
  fd.set('documentType', 'FINANCIAL_STATEMENT');
  fd.set('classification', 'INTERNAL');
  fd.set('title', title || file.name);
  fd.set('organizationId', organizationId);
  fd.set('file', file);
  const res = await fetch('/api/documents', {method: 'POST', body: fd});
  const json = (await res.json()) as {ok: boolean; data?: {id: string}; error?: string};
  if (!res.ok || !json.ok || !json.data?.id) {
    throw new Error(json.error ?? 'Failed to upload supporting remittance proof.');
  }
  return json.data.id;
}

function defaultFyForDate(isoDate: string): string {
  const y = Number(isoDate.slice(0, 4));
  const m = Number(isoDate.slice(5, 7));
  if (!Number.isFinite(y) || !Number.isFinite(m)) return '2026-27';
  const start = m >= 4 ? y : y - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

export function CorporateFundsWorkspace({data}: {data: PartnerFundWorkspaceData}) {
  const router = useRouter();
  const {run, isPending, error, setError} = useActionRunner();
  const formRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const todayIso = new Date().toISOString().slice(0, 10);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [transactionDate, setTransactionDate] = useState(todayIso);
  const [financialYear, setFinancialYear] = useState(defaultFyForDate(todayIso));
  const [fyTouched, setFyTouched] = useState(false);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('RTGS_NEFT');
  const [bankReference, setBankReference] = useState('');
  const [remitterBank, setRemitterBank] = useState('');
  const [projectId, setProjectId] = useState('__pool__');
  const [narration, setNarration] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [existingDocId, setExistingDocId] = useState<string | null>(null);
  const [existingDocLabel, setExistingDocLabel] = useState<string | null>(null);
  const pagedSubmissions = usePagedList(data.submissions, 20);
  const pagedReceipts = usePagedList(data.ledgerReceipts, 20);
  const [isUploading, setIsUploading] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setAmount('');
    setTransactionDate(todayIso);
    setFinancialYear(defaultFyForDate(todayIso));
    setFyTouched(false);
    setPaymentMode('RTGS_NEFT');
    setBankReference('');
    setRemitterBank('');
    setProjectId('__pool__');
    setNarration('');
    setProofFile(null);
    setExistingDocId(null);
    setExistingDocLabel(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const startEdit = (row: PartnerFundWorkspaceData['submissions'][number]) => {
    setEditingId(row.id);
    setAmount(String(Number(row.amount)));
    setTransactionDate(row.transactionDate);
    setFinancialYear(row.financialYear ?? defaultFyForDate(row.transactionDate));
    setFyTouched(true);
    setPaymentMode((row.paymentMode as PaymentMode) || 'RTGS_NEFT');
    setBankReference(row.bankReference);
    setRemitterBank(row.remitterBank ?? '');
    setProjectId(row.projectId ?? '__pool__');
    setNarration(row.narration);
    setProofFile(null);
    setExistingDocId(row.sourceDocumentId);
    setExistingDocLabel(row.documentFileName ?? row.documentTitle ?? null);
    if (fileRef.current) fileRef.current.value = '';
    setError(null);
    requestAnimationFrame(() => formRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'}));
  };

  const parsedAmount = Number(amount);
  const busy = isPending || isUploading;

  async function handleSubmit() {
    let docId = existingDocId;
    if (proofFile) {
      setIsUploading(true);
      setError(null);
      try {
        docId = await uploadTransferProof(
          proofFile,
          `${data.org.displayName ?? data.org.legalName} CSR transfer (${bankReference || transactionDate})`,
          data.org.id,
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Document upload failed.');
        setIsUploading(false);
        return;
      } finally {
        setIsUploading(false);
      }
    }

    const payload = {
      amount: parsedAmount,
      transactionDate,
      financialYear,
      paymentMode,
      bankReference,
      remitterBank,
      projectId: projectId === '__pool__' ? null : projectId,
      sourceDocumentId: docId,
      narration,
    };

    if (editingId) {
      await run(() => updatePartnerFundAction({...payload, submissionId: editingId}), {
        onSuccess: () => {
          resetForm();
          router.refresh();
        },
      });
    } else {
      await run(() => submitPartnerFundAction(payload), {
        onSuccess: () => {
          resetForm();
          router.refresh();
        },
      });
    }
  }

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiTile
          label="Approved Funds Sent"
          value={formatINRCompact(data.kpis.approvedTotal)}
          definition="Credited in District CSR Passbook"
        />
        <KpiTile
          label="Pending Nodal Approval"
          value={formatINRCompact(data.kpis.pendingTotal)}
          definition={`${data.kpis.pendingCount} remittance(s) awaiting review`}
        />
        <KpiTile
          label="Sanctioned to Projects"
          value={formatINRCompact(data.kpis.allocatedTotal)}
          definition={`Unallocated pool: ${formatINRCompact(data.kpis.unallocatedBalance)}`}
        />
        <KpiTile
          label="Returned Entries"
          value={String(data.kpis.returnedCount)}
          definition={`${data.kpis.partneredProjectsCount} partnered project(s)`}
        />
      </div>

      {data.kpis.returnedCount > 0 ? (
        <AlertBanner
          tone="warning"
          title={`${data.kpis.returnedCount} remittance submission(s) returned by Nodal Officer`}
          description="Check the Nodal Officer comment in your submissions table below, click Edit / Resubmit, and attach any clarified UTR or bank proof."
        />
      ) : null}

      {error ? <AlertBanner tone="danger" title={error} /> : null}

      <div ref={formRef}>
        <SurfaceCard
          title={editingId ? 'Edit & Resubmit CSR Fund Remittance' : 'Log CSR Funds Sent to Ramgarh District'}
          subtitle="Record CSR bank transfers, RTGS/NEFT remittances, cheques, or direct scheme deposits. Entries appear in the District CSR Passbook once approved by the Nodal Officer."
          action={
            editingId ? (
              <Button size="small" variant="ghost" onClick={resetForm}>
                Cancel edit
              </Button>
            ) : undefined
          }
        >
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="flex flex-col gap-1">
                <Input
                  label="Amount Sent (₹)"
                  type="number"
                  value={amount}
                  onChange={setAmount}
                  placeholder="e.g. 2500000"
                  isRequired
                />
                {Number.isFinite(parsedAmount) && parsedAmount > 0 ? (
                  <span className="font-mono text-caption-1-medium text-portal-kpi-accent tabular-nums">
                    = {formatINR(parsedAmount)} ({formatINRCompact(parsedAmount)})
                  </span>
                ) : null}
              </div>

              <Input
                label="Transfer / Remittance Date"
                type="date"
                value={transactionDate}
                onChange={(val) => {
                  setTransactionDate(val);
                  if (!fyTouched && val.length >= 7) {
                    setFinancialYear(defaultFyForDate(val));
                  }
                }}
                isRequired
              />

              <Input
                label="Financial Year"
                value={financialYear}
                onChange={(val) => {
                  setFyTouched(true);
                  setFinancialYear(val);
                }}
                placeholder="e.g. 2026-27"
              />

              <Select
                label="Payment Mode"
                selectedKey={paymentMode}
                onSelectionChange={(k) => k && setPaymentMode(String(k) as PaymentMode)}
              >
                {Object.entries(PAYMENT_MODE_LABELS).map(([k, label]) => (
                  <SelectItem key={k} id={k}>
                    {label}
                  </SelectItem>
                ))}
              </Select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Input
                label="UTR / RTGS / Cheque Reference"
                value={bankReference}
                onChange={setBankReference}
                placeholder="e.g. SBINR52026120198451"
                isRequired
              />

              <Input
                label="Sending Bank / Branch (optional)"
                value={remitterBank}
                onChange={setRemitterBank}
                placeholder="e.g. SBI Corporate Account"
              />

              <Select
                label="Allocation Target"
                selectedKey={projectId}
                onSelectionChange={(k) => k && setProjectId(String(k))}
              >
                <SelectItem id="__pool__">District CSR General Pool (Unassigned)</SelectItem>
                {data.projects.map((pr) => (
                  <SelectItem key={pr.id} id={pr.id}>
                    {`${pr.referenceNumber} · ${pr.title}`}
                  </SelectItem>
                ))}
              </Select>
            </div>

            <Textarea
              label="Transfer Remarks / CSR Tranche Purpose"
              value={narration}
              onChange={setNarration}
              placeholder="e.g. Tranche 1 CSR remittance against sanction order / education & health sector allocation."
              rows={2}
              isRequired
            />

            <div className="flex flex-col gap-1.5 border border-separator-border bg-background-secondary-default p-3.5">
              <label className="flex items-center gap-1.5 text-body-2-medium text-text-primary" htmlFor="partner-fund-proof">
                <RiUploadCloud2Line className="size-4 text-portal-active" aria-hidden="true" />
                <span>Supporting Bank Advice / RTGS Receipt (PDF or image, optional)</span>
              </label>
              <input
                ref={fileRef}
                id="partner-fund-proof"
                type="file"
                accept=".pdf,image/*"
                onChange={(e) => setProofFile(e.target.files?.[0] ?? null)}
                className="block w-full border border-border-button-default bg-background-primary-default px-3 py-2 text-body-2-regular text-text-primary file:me-3 file:border-0 file:bg-background-secondary-default file:px-3 file:py-1 file:text-caption-1-semibold file:text-text-primary"
              />
              {existingDocId && !proofFile ? (
                <div className="flex flex-wrap items-center justify-between gap-2 text-caption-1-regular text-text-secondary">
                  <span>Current attachment: {existingDocLabel ?? 'Uploaded receipt'}</span>
                  <a href={`/api/documents/${existingDocId}`} className="text-portal-active hover:underline">
                    Download existing file
                  </a>
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              {editingId ? (
                <Button variant="ghost" onClick={resetForm}>
                  Cancel
                </Button>
              ) : null}
              <Button
                variant="primary"
                leadingIcon={editingId ? RiEditLine : RiAddCircleLine}
                disabled={busy || !(parsedAmount > 0) || !transactionDate || !bankReference.trim() || !narration.trim()}
                onClick={handleSubmit}
              >
                {isUploading
                  ? 'Uploading proof…'
                  : isPending
                    ? 'Saving…'
                    : editingId
                      ? 'Save & Resubmit for Approval'
                      : 'Submit for Nodal Approval'}
              </Button>
            </div>
          </div>
        </SurfaceCard>
      </div>

      <Tabs defaultSelectedKey={data.submissions.length > 0 ? 'submissions' : 'passbook'}>
        <TabList
          aria-label="CSR Partner Fund History"
          className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <Tab id="submissions" count={data.submissions.length}>
            Submitted Remittances
          </Tab>
          <Tab id="passbook" count={data.ledgerReceipts.length}>
            Verified District Passbook
          </Tab>
        </TabList>

        <TabPanel id="submissions">
          <SurfaceCard
            title="Submitted Remittances & Approval Status"
            subtitle="Edit or withdraw pending/returned remittances anytime before Nodal approval. Approved remittances lock into the District CSR Passbook."
          >
            {data.submissions.length === 0 ? (
              <EmptyStateCard
                title="No self-submitted remittances yet"
                description="Log a CSR fund transfer above when your organization sends funds to Ramgarh District."
              />
            ) : (
              <SimpleTable
                ariaLabel="CSR Partner fund submissions"
                headers={['Date / FY', 'Amount', 'UTR & Mode', 'Allocation Scope', 'Status & Remarks', 'Proof', 'Action']}
              >
                {pagedSubmissions.items.map((row) => {
                  const st = STATUS_META[row.status] ?? {label: row.status, tone: 'neutral' as const};
                  const editable = row.status === 'PENDING' || row.status === 'RETURNED';
                  return (
                    <SimpleRow key={row.id}>
                      <SimpleCell>
                        <div className="whitespace-nowrap font-medium text-text-primary">{formatDate(row.transactionDate)}</div>
                        <div className="text-caption-1-regular text-text-tertiary">{row.financialYear ? `FY ${row.financialYear}` : '—'}</div>
                      </SimpleCell>
                      <SimpleCell>
                        <span className="font-mono font-semibold text-text-primary tabular-nums">
                          {formatINR(Number(row.amount))}
                        </span>
                      </SimpleCell>
                      <SimpleCell>
                        <code className="font-mono text-caption-1-semibold text-text-primary" dir="ltr">
                          {row.bankReference}
                        </code>
                        <div className="text-caption-1-regular text-text-tertiary">
                          {PAYMENT_MODE_LABELS[(row.paymentMode as PaymentMode) || 'RTGS_NEFT'] ?? row.paymentMode}
                          {row.remitterBank ? ` · ${row.remitterBank}` : ''}
                        </div>
                      </SimpleCell>
                      <SimpleCell>
                        {row.projectId && row.projectReference ? (
                          <Link href={`/corporate/projects/${row.projectId}`} className="text-body-2-medium text-portal-active hover:underline">
                            {row.projectReference} · {row.projectTitle}
                          </Link>
                        ) : (
                          <span className="text-body-2-regular text-text-secondary">District CSR General Pool</span>
                        )}
                        <div className="mt-0.5 line-clamp-2 text-caption-1-regular text-text-tertiary">{row.narration}</div>
                      </SimpleCell>
                      <SimpleCell>
                        <ToneChip tone={st.tone} label={st.label} />
                        {row.reviewComment ? (
                          <p className="mt-1 text-caption-1-regular text-text-secondary">
                            {row.reviewedByName ? `${row.reviewedByName}: ` : ''}
                            {row.reviewComment}
                          </p>
                        ) : null}
                      </SimpleCell>
                      <SimpleCell>
                        {row.sourceDocumentId ? (
                          <a
                            href={`/api/documents/${row.sourceDocumentId}`}
                            className="inline-flex items-center gap-1 text-caption-1-medium text-portal-active hover:underline"
                          >
                            <RiDownloadLine className="size-3.5 shrink-0" aria-hidden="true" />
                            <span>View file</span>
                          </a>
                        ) : (
                          <span className="text-caption-1-regular text-text-tertiary">—</span>
                        )}
                      </SimpleCell>
                      <SimpleCell align="end">
                        {editable ? (
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <Button size="small" variant="secondary" leadingIcon={RiEditLine} onClick={() => startEdit(row)}>
                              {row.status === 'RETURNED' ? 'Fix & Resubmit' : 'Edit'}
                            </Button>
                            <Button
                              size="small"
                              variant="ghost"
                              leadingIcon={RiCloseCircleLine}
                              disabled={busy}
                              onClick={() =>
                                run(() => withdrawPartnerFundAction({submissionId: row.id}), {
                                  onSuccess: () => router.refresh(),
                                })
                              }
                            >
                              Withdraw
                            </Button>
                          </div>
                        ) : (
                          <span className="text-caption-1-regular text-text-tertiary">Locked</span>
                        )}
                      </SimpleCell>
                    </SimpleRow>
                  );
                })}
              </SimpleTable>
            )}
            {data.submissions.length > 0 ? (
              <ListPagination
                page={pagedSubmissions.page}
                totalPages={pagedSubmissions.totalPages}
                total={pagedSubmissions.total}
                pageSize={pagedSubmissions.pageSize}
                onChange={pagedSubmissions.setPage}
              />
            ) : null}
          </SurfaceCard>
        </TabPanel>

        <TabPanel id="passbook">
          <SurfaceCard
            title="Verified District CSR Passbook Receipts"
            subtitle="Official bank credits verified by the District CSR Cell / Nodal Officer for your company."
          >
            {data.ledgerReceipts.length === 0 ? (
              <EmptyStateCard
                title="No verified credits recorded yet"
                description="Approved CSR remittances will appear here once verified by the District CSR Nodal Officer."
              />
            ) : (
              <SimpleTable
                ariaLabel="Verified CSR passbook credits"
                headers={['Credit Date', 'Amount Credited', 'Allocated to Schemes', 'Bank Ref / Order', 'Narration & Target', 'Proof']}
              >
                {pagedReceipts.items.map((r) => (
                  <SimpleRow key={r.id}>
                    <SimpleCell className="whitespace-nowrap">{formatDate(r.transactionDate)}</SimpleCell>
                    <SimpleCell>
                      <span className="font-mono font-semibold text-portal-kpi-accent tabular-nums">
                        {formatINR(Number(r.amount))}
                      </span>
                    </SimpleCell>
                    <SimpleCell className="font-mono tabular-nums text-text-secondary">
                      {formatINR(r.allocatedAmount)}
                    </SimpleCell>
                    <SimpleCell>
                      <code className="font-mono text-caption-1-regular text-text-primary" dir="ltr">
                        {r.bankReference ?? 'District Record'}
                      </code>
                    </SimpleCell>
                    <SimpleCell>
                      <div className="flex items-center gap-1.5 text-caption-1-medium text-text-secondary">
                        <RiBankLine className="size-3.5 shrink-0" aria-hidden="true" />
                        <span>{r.projectReference ? `${r.projectReference} · ${r.projectTitle}` : 'District CSR General Pool'}</span>
                      </div>
                      <p className="mt-0.5 text-caption-1-regular text-text-tertiary">{r.narration}</p>
                    </SimpleCell>
                    <SimpleCell>
                      {r.sourceDocumentId ? (
                        <a
                          href={`/api/documents/${r.sourceDocumentId}`}
                          className="inline-flex items-center gap-1 text-caption-1-medium text-portal-active hover:underline"
                        >
                          <RiDownloadLine className="size-3.5 shrink-0" aria-hidden="true" />
                          <span>Receipt</span>
                        </a>
                      ) : (
                        <span className="text-caption-1-regular text-text-tertiary">—</span>
                      )}
                    </SimpleCell>
                  </SimpleRow>
                ))}
              </SimpleTable>
            )}
            {data.ledgerReceipts.length > 0 ? (
              <ListPagination
                page={pagedReceipts.page}
                totalPages={pagedReceipts.totalPages}
                total={pagedReceipts.total}
                pageSize={pagedReceipts.pageSize}
                onChange={pagedReceipts.setPage}
              />
            ) : null}
          </SurfaceCard>
        </TabPanel>
      </Tabs>
    </div>
  );
}
