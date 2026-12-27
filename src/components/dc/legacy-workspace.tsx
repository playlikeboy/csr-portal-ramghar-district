'use client';

import {useState} from 'react';
import Link from 'next/link';
import {RiAddCircleLine, RiBankLine, RiFileHistoryLine} from '@remixicon/react';
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Select, SelectItem} from '@/components/base/select/select';
import {Textarea} from '@/components/base/textarea/textarea';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {AlertBanner, EmptyStateCard, ProjectStatusBadge, SurfaceCard, ToneChip} from '@/components/ui/common';
import {ListPagination, usePagedList} from '@/components/ui/list-pagination';
import {ProjectCoverEditor} from '@/components/projects/project-cover-editor';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {SECTOR_META, formatDate, formatINRCompact} from '@/lib/format';
import {createHistoricalProjectAction} from '@/server/actions/dc';
import type {Sector} from '@/server/db/schema';
import type {DcExecutiveData, MasterRegisterBucket} from '@/server/services/dc-dashboard';

async function uploadLegacyDoc(file: File, title: string): Promise<string> {
  const fd = new FormData();
  fd.set('documentType', 'APPROVAL_ORDER');
  fd.set('classification', 'INTERNAL');
  fd.set('title', title || file.name);
  fd.set('file', file);
  const res = await fetch('/api/documents', {method: 'POST', body: fd});
  const json = (await res.json()) as {ok: boolean; data?: {id: string}; error?: string};
  if (!res.ok || !json.ok || !json.data?.id) {
    throw new Error(json.error ?? 'Supporting document upload failed.');
  }
  return json.data.id;
}

export function LegacyWorkspace({data}: {data: DcExecutiveData}) {
  const {run, isPending, error, setError} = useActionRunner();
  const pagedHistory = usePagedList(data.historicalProjects, 20);
  const [isUploading, setIsUploading] = useState(false);
  const [showForm, setShowForm] = useState(data.historicalProjects.length === 0);
  const opts = data.masterOptions;
  const todayIso = new Date().toISOString().slice(0, 10);

  const [financialYear, setFinancialYear] = useState('2024-25');
  const [title, setTitle] = useState('');
  const [sector, setSector] = useState<Sector>('EDUCATION');
  const [departmentId, setDepartmentId] = useState(opts.departments[0]?.id ?? '');
  const [blockId, setBlockId] = useState(opts.blocks[0]?.id ?? '');
  const [panchayat, setPanchayat] = useState('');
  const [village, setVillage] = useState('');
  const [sanctionNo, setSanctionNo] = useState('');
  const [sanctionDate, setSanctionDate] = useState('2024-08-15');
  const [sanctionedAmount, setSanctionedAmount] = useState('');
  const [releasedAmount, setReleasedAmount] = useState('');
  const [expenditureVerified, setExpenditureVerified] = useState('');
  const [progressBucket, setProgressBucket] = useState<MasterRegisterBucket>('COMPLETED');
  const [physicalPercent, setPhysicalPercent] = useState('100');
  const [corporateId, setCorporateId] = useState<string>('__none__');
  const [agencyId, setAgencyId] = useState<string>('__none__');
  const [needStatement, setNeedStatement] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [coverImageUrl, setCoverImageUrl] = useState('');

  const busy = isPending || isUploading;

  async function handleSubmit() {
    let documentId: string | null = null;
    if (docFile) {
      setIsUploading(true);
      try {
        documentId = await uploadLegacyDoc(docFile, `${sanctionNo || title} (${financialYear}) sanction / UC`);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Document upload failed.');
        return;
      } finally {
        setIsUploading(false);
      }
    }
    await run(
      () =>
        createHistoricalProjectAction({
          title,
          financialYear,
          sector,
          departmentId,
          blockId,
          panchayat,
          village,
          needStatement,
          sanctionLetterNo: sanctionNo,
          sanctionLetterDate: sanctionDate || todayIso,
          sanctionedAmount: Number(sanctionedAmount),
          releasedAmount: Number(releasedAmount || 0),
          expenditureVerified: Number(expenditureVerified || 0),
          progressBucket,
          physicalPercent: Number(physicalPercent || 0),
          corporateId: corporateId === '__none__' ? null : corporateId,
          agencyId: agencyId === '__none__' ? null : agencyId,
          documentId,
          coverImageUrl: coverImageUrl.trim() || null,
        }),
      {
        onSuccess: () => {
          setTitle('');
          setSanctionNo('');
          setSanctionedAmount('');
          setReleasedAmount('');
          setExpenditureVerified('');
          setNeedStatement('');
          setDocFile(null);
          setCoverImageUrl('');
        },
      },
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {error ? <AlertBanner tone="danger" title={error} /> : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border border-border-button-default bg-background-primary-default px-4 py-3 shadow-2xs">
        <div className="flex flex-col">
          <span className="text-body-2-semibold text-text-primary">
            {data.historicalProjects.length} historical CSR record(s) onboarded
          </span>
          <span className="text-caption-1-regular text-text-secondary">
            Prior-year projects, sanction orders, and utilization certificates linked to the Master Register.
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ButtonLink href="/dc/funds?tab=receipts#direct-deposit" size="small" variant="secondary" leadingIcon={RiBankLine}>
            Record Fund Receipt
          </ButtonLink>
          <Button
            size="small"
            variant={showForm ? 'ghost' : 'primary'}
            leadingIcon={RiAddCircleLine}
            onClick={() => setShowForm((v) => !v)}
          >
            {showForm ? 'Hide Form' : 'Add Past-Year Record'}
          </Button>
        </div>
      </div>

      {showForm ? (
        <SurfaceCard
          title="Add Prior-Year CSR Project Record"
          subtitle="Populates Master Register, Monitoring, and Portfolio Expenditure."
        >
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Select label="Financial year" selectedKey={financialYear} onSelectionChange={(k) => setFinancialYear(String(k))}>
              <SelectItem id="2023-24">FY 2023-24</SelectItem>
              <SelectItem id="2024-25">FY 2024-25</SelectItem>
              <SelectItem id="2025-26">FY 2025-26</SelectItem>
              <SelectItem id="2026-27">FY 2026-27</SelectItem>
            </Select>
            <Select label="Sector" selectedKey={sector} onSelectionChange={(k) => setSector(String(k) as Sector)}>
              {Object.entries(SECTOR_META).map(([k, v]) => (
                <SelectItem key={k} id={k}>
                  {v.label}
                </SelectItem>
              ))}
            </Select>
            <Select
              label="Current work status"
              selectedKey={progressBucket}
              onSelectionChange={(k) => {
                const next = String(k) as MasterRegisterBucket;
                setProgressBucket(next);
                if (next === 'COMPLETED') setPhysicalPercent('100');
                if (next === 'SANCTIONED_NOT_STARTED') setPhysicalPercent('0');
              }}
            >
              <SelectItem id="COMPLETED">Completed</SelectItem>
              <SelectItem id="IN_PROGRESS">In Progress</SelectItem>
              <SelectItem id="DELAYED">Delayed</SelectItem>
              <SelectItem id="SANCTIONED_NOT_STARTED">Sanctioned — Work Not Started</SelectItem>
            </Select>
          </div>

          <Input label="Project / work title" value={title} onChange={setTitle} placeholder="e.g. Digital classrooms & RO units at Patratu High School" isRequired />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Select label="Block" selectedKey={blockId} onSelectionChange={(k) => setBlockId(String(k))}>
              {opts.blocks.map((b) => (
                <SelectItem key={b.id} id={b.id}>
                  {b.name}
                </SelectItem>
              ))}
            </Select>
            <Select label="Department" selectedKey={departmentId} onSelectionChange={(k) => setDepartmentId(String(k))}>
              {opts.departments.map((d) => (
                <SelectItem key={d.id} id={d.id}>
                  {d.name}
                </SelectItem>
              ))}
            </Select>
            <Input label="Panchayat (optional)" value={panchayat} onChange={setPanchayat} />
            <Input label="Village / habitations (optional)" value={village} onChange={setVillage} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input label="Sanction letter / order no." value={sanctionNo} onChange={setSanctionNo} placeholder="DC-RGH/CSR/2024/42" isRequired />
            <Input label="Sanction letter date" type="date" value={sanctionDate} onChange={setSanctionDate} isRequired />
            <Select label="CSR partner company (optional)" selectedKey={corporateId} onSelectionChange={(k) => setCorporateId(String(k))}>
              <SelectItem id="__none__">Not linked / Multiple</SelectItem>
              {opts.corporates.map((c) => (
                <SelectItem key={c.id} id={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </Select>
            <Select label="Implementing agency (optional)" selectedKey={agencyId} onSelectionChange={(k) => setAgencyId(String(k))}>
              <SelectItem id="__none__">Department / Direct</SelectItem>
              {opts.agencies.map((a) => (
                <SelectItem key={a.id} id={a.id}>
                  {a.name}
                </SelectItem>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input label="Sanctioned amount (₹)" type="number" value={sanctionedAmount} onChange={setSanctionedAmount} isRequired />
            <Input label="Funds released (₹)" type="number" value={releasedAmount} onChange={setReleasedAmount} />
            <Input label="Verified expenditure (₹)" type="number" value={expenditureVerified} onChange={setExpenditureVerified} />
            <Input label="Physical progress (%)" type="number" value={physicalPercent} onChange={setPhysicalPercent} />
          </div>

          <Textarea label="Scope & key deliverables" value={needStatement} onChange={setNeedStatement} rows={2} isRequired />

          <div className="flex flex-col gap-1.5">
            <label className="text-body-2-medium text-text-primary" htmlFor="legacy-project-doc">
              Attach Sanction Order / Utilization Certificate / Completion Document (PDF or image)
            </label>
            <input
              id="legacy-project-doc"
              type="file"
              accept=".pdf,image/*"
              onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}
              className="block w-full rounded-xl border border-border-button-default bg-background-secondary-default px-3 py-2 text-body-2-regular text-text-primary file:me-3 file:rounded-lg file:border-0 file:bg-background-primary-default file:px-3 file:py-1 file:text-caption-1-semibold file:text-text-primary"
            />
          </div>

          <div className="border-t border-separator-border pt-3">
            <p className="mb-2 text-body-2-medium text-text-primary">Project Card Photo (Optional — shown on /projects)</p>
            <ProjectCoverEditor value={coverImageUrl} onChange={(url) => setCoverImageUrl(url ?? '')} />
          </div>

          <div>
            <Button
              variant="primary"
              leadingIcon={RiAddCircleLine}
              disabled={busy || !title.trim() || !sanctionNo.trim() || !sanctionedAmount || Number(sanctionedAmount) <= 0 || !needStatement.trim()}
              onClick={handleSubmit}
            >
              {isUploading ? 'Uploading document…' : isPending ? 'Saving historical record…' : 'Save Past Year CSR Record'}
            </Button>
          </div>
        </div>
      </SurfaceCard>
      ) : null}

      <SurfaceCard
        title="Onboarded Historical CSR Projects"
        subtitle="Past 2–3 years records added with sanction letters and supporting documentation."
      >
        {data.historicalProjects.length === 0 ? (
          <EmptyStateCard
            title="No historical records onboarded yet"
            description="Submit prior-year CSR projects above so past progress and utilization appear alongside current projects."
          />
        ) : (
          <SimpleTable ariaLabel="Historical CSR projects" headers={['Project', 'FY', 'Block', 'Sanction Order', 'Status', 'Sanctioned']}>
            {pagedHistory.items.map((h) => (
              <SimpleRow key={h.id}>
                <SimpleCell>
                  <Link href={`/admin/projects/${h.id}`} className="font-medium text-text-primary hover:text-accent-600 hover:underline">
                    {h.title}
                  </Link>
                  <div className="text-caption-1-regular text-text-tertiary">{h.referenceNumber}</div>
                </SimpleCell>
                <SimpleCell>
                  <ToneChip tone="info" label={h.financialYear ?? 'Prior FY'} />
                </SimpleCell>
                <SimpleCell>{h.blockName}</SimpleCell>
                <SimpleCell>
                  <div className="flex items-center gap-1 text-caption-1-medium">
                    <RiFileHistoryLine className="size-3.5" aria-hidden="true" />
                    <span>{h.approvalReference ?? '—'}</span>
                  </div>
                  <div className="text-caption-1-regular text-text-tertiary">
                    {h.sanctionLetterDate ? formatDate(h.sanctionLetterDate) : ''}
                  </div>
                </SimpleCell>
                <SimpleCell>
                  <ProjectStatusBadge status={h.status} />
                </SimpleCell>
                <SimpleCell align="end">{formatINRCompact(Number(h.approvedBudget ?? h.estimatedBudget))}</SimpleCell>
              </SimpleRow>
            ))}
          </SimpleTable>
        )}
        {data.historicalProjects.length > 0 ? (
          <ListPagination
            page={pagedHistory.page}
            totalPages={pagedHistory.totalPages}
            total={pagedHistory.total}
            pageSize={pagedHistory.pageSize}
            onChange={pagedHistory.setPage}
          />
        ) : null}
      </SurfaceCard>
    </div>
  );
}
