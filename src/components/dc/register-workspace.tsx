'use client';

import {useMemo, useState} from 'react';
import Link from 'next/link';
import {RiArrowRightUpLine, RiBuilding2Line, RiCheckLine, RiDownloadLine, RiEditLine, RiRestartLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {SearchField} from '@/components/base/search-field/search-field';
import {Select, SelectItem} from '@/components/base/select/select';
import {Tab, TabList, TabPanel, Tabs} from '@/components/base/tabs/tabs';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {AlertBanner, EmptyStateCard, KpiTile, SurfaceCard, ToneChip} from '@/components/ui/common';
import {ListPagination, usePagedList} from '@/components/ui/list-pagination';
import {ProgressBar} from '@/components/ui/progress';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {SECTOR_META, formatDate, formatINRCompact} from '@/lib/format';
import {recordIndustryFinancialsAction} from '@/server/actions/dc';
import type {DcExecutiveData, MasterRegisterBucket} from '@/server/services/dc-dashboard';
import {cx} from '@/utils/cx';

const BUCKET_LABELS: Record<MasterRegisterBucket, string> = {
  SANCTIONED_NOT_STARTED: 'Sanctioned',
  IN_PROGRESS: 'In Progress',
  DELAYED: 'Delayed',
  COMPLETED: 'Completed',
};

const BUCKET_TONES: Record<MasterRegisterBucket, 'info' | 'warning' | 'danger' | 'success'> = {
  SANCTIONED_NOT_STARTED: 'info',
  IN_PROGRESS: 'info',
  DELAYED: 'danger',
  COMPLETED: 'success',
};

function csvEscape(v: string | number | null | undefined): string {
  const s = String(v ?? '');
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function RegisterWorkspace({
  data,
  initialTab = 'register',
  initialBucket,
  initialBlock,
  canEditIndustries,
}: {
  data: DcExecutiveData;
  initialTab?: 'register' | 'industries';
  initialBucket?: MasterRegisterBucket | 'ALL';
  initialBlock?: string;
  canEditIndustries: boolean;
}) {
  const {run, isPending, error} = useActionRunner();
  const [selectedTab, setSelectedTab] = useState<'register' | 'industries'>(initialTab);
  const [prevInitialTab, setPrevInitialTab] = useState(initialTab);
  if (prevInitialTab !== initialTab) {
    setPrevInitialTab(initialTab);
    setSelectedTab(initialTab);
  }

  // Master Register filters
  const [bucketFilter, setBucketFilter] = useState<MasterRegisterBucket | 'ALL'>(initialBucket ?? 'ALL');
  const [prevInitialBucket, setPrevInitialBucket] = useState(initialBucket);
  if (prevInitialBucket !== initialBucket) {
    setPrevInitialBucket(initialBucket);
    setBucketFilter(initialBucket ?? 'ALL');
  }
  const [blockFilter, setBlockFilter] = useState<string>(initialBlock || 'ALL');
  const [prevInitialBlock, setPrevInitialBlock] = useState(initialBlock);
  if (prevInitialBlock !== initialBlock) {
    setPrevInitialBlock(initialBlock);
    setBlockFilter(initialBlock || 'ALL');
  }
  const [sectorFilter, setSectorFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [industrySearch, setIndustrySearch] = useState('');

  // Modal editor for industry financials
  const [editingOrgId, setEditingOrgId] = useState<string | null>(null);
  const [finYear, setFinYear] = useState('2025-26');
  const [turnover, setTurnover] = useState('');
  const [netProfit, setNetProfit] = useState('');
  const [obligation, setObligation] = useState('');

  const filteredRegister = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.masterRegister.filter((r) => {
      if (bucketFilter !== 'ALL' && r.bucket !== bucketFilter) return false;
      if (blockFilter !== 'ALL' && r.blockName !== blockFilter) return false;
      if (sectorFilter !== 'ALL' && r.sector !== sectorFilter) return false;
      if (q && !`${r.title} ${r.referenceNumber} ${r.blockName} ${r.departmentName} ${r.approvalReference ?? ''}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [data.masterRegister, bucketFilter, blockFilter, sectorFilter, search]);

  const registerTotals = useMemo(() => {
    const sanctioned = filteredRegister.reduce((s, r) => s + r.sanctionedAmount, 0);
    const verified = filteredRegister.reduce((s, r) => s + r.expenditureVerified, 0);
    const avgProgress = filteredRegister.length
      ? Math.round(filteredRegister.reduce((s, r) => s + r.physicalPercent, 0) / filteredRegister.length)
      : 0;
    return {sanctioned, verified, avgProgress};
  }, [filteredRegister]);

  const pagedRegister = usePagedList(filteredRegister, 20);

  const hasRegisterFilters = bucketFilter !== 'ALL' || blockFilter !== 'ALL' || sectorFilter !== 'ALL' || search.trim() !== '';
  const resetRegisterFilters = () => {
    setBucketFilter('ALL');
    setBlockFilter('ALL');
    setSectorFilter('ALL');
    setSearch('');
  };

  function openIndustryEdit(row: DcExecutiveData['industryOverview'][number]) {
    setEditingOrgId(row.id);
    setFinYear(row.financialDataYear ?? '2025-26');
    setTurnover(row.annualTurnover !== null ? String(row.annualTurnover) : '');
    setNetProfit(row.averageNetProfit !== null ? String(row.averageNetProfit) : '');
    setObligation(row.statutoryCsrObligation !== null ? String(row.statutoryCsrObligation) : '');
  }

  async function saveIndustryFin() {
    if (!editingOrgId) return;
    await run(
      () =>
        recordIndustryFinancialsAction({
          organizationId: editingOrgId,
          financialDataYear: finYear,
          annualTurnover: turnover ? Number(turnover) : null,
          averageNetProfit: netProfit ? Number(netProfit) : null,
          statutoryCsrObligation: obligation ? Number(obligation) : null,
          verified: true,
        }),
      {onSuccess: () => setEditingOrgId(null)},
    );
  }

  function exportCsv() {
    const header = [
      'Reference',
      'Project Title',
      'Stage',
      'Block',
      'Department',
      'Sector',
      'Financial Year',
      'Sanction Letter',
      'Sanctioned INR',
      'Verified Expenditure INR',
      'Physical %',
    ];
    const lines = [
      header.map(csvEscape).join(','),
      ...filteredRegister.map((r) =>
        [
          r.referenceNumber,
          r.title,
          BUCKET_LABELS[r.bucket],
          r.blockName,
          r.departmentName,
          SECTOR_META[r.sector].label,
          r.financialYear ?? 'Current',
          r.approvalReference ?? '',
          r.sanctionedAmount,
          r.expenditureVerified,
          r.physicalPercent,
        ]
          .map(csvEscape)
          .join(','),
      ),
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ramgarh-csr-master-register-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const filteredIndustries = useMemo(() => {
    const q = industrySearch.trim().toLowerCase();
    if (!q) return data.industryOverview;
    return data.industryOverview.filter((ind) =>
      `${ind.legalName} ${ind.displayName} ${ind.cin ?? ''}`.toLowerCase().includes(q),
    );
  }, [data.industryOverview, industrySearch]);
  const pagedIndustries = usePagedList(filteredIndustries, 20);

  const verifiedIndustriesCount = data.industryOverview.filter((i) => i.financialDataVerified).length;
  const totalStatutoryObligation = data.industryOverview.reduce((s, i) => s + (i.statutoryCsrObligation ?? 0), 0);
  const totalDistrictCommit = data.industryOverview.reduce((s, i) => s + i.districtCommitments, 0);
  const editingOrg = data.industryOverview.find((o) => o.id === editingOrgId) ?? null;

  return (
    <div className="flex flex-col gap-5">
      {error ? <AlertBanner tone="danger" title={error} /> : null}

      <Tabs
        selectedKey={selectedTab}
        onSelectionChange={(k) => setSelectedTab(String(k) as 'register' | 'industries')}
      >
        <TabList
          aria-label="Master Register and Industry Overview"
          className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <Tab id="register" count={data.masterRegister.length}>Master Register</Tab>
          <Tab id="industries" count={data.industryOverview.length}>Industry Overview</Tab>
        </TabList>

        <TabPanel id="register">
          <div className="flex flex-col gap-5">
            {/* Minimal Live Summary Row */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <KpiTile label="Matching Schemes" value={filteredRegister.length} definition={`of ${data.masterRegister.length} total`} />
              <KpiTile label="Sanctioned Outlay" value={formatINRCompact(registerTotals.sanctioned)} definition="Filtered works total" />
              <KpiTile label="Verified Spent" value={formatINRCompact(registerTotals.verified)} definition="District-checked spend" />
              <KpiTile label="Avg. Progress" value={`${registerTotals.avgProgress}%`} definition="Physical completion" />
            </div>

            {/* Clean Single-Card Filter Bar */}
            <SurfaceCard padding="sm">
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by stage">
                    {(
                      [
                        {id: 'ALL' as const, label: 'All', count: data.masterRegister.length},
                        ...(Object.keys(BUCKET_LABELS) as MasterRegisterBucket[]).map((k) => ({
                          id: k,
                          label: BUCKET_LABELS[k],
                          count: data.masterRegister.filter((r) => r.bucket === k).length,
                        })),
                      ]
                    ).map((chip) => {
                      const active = bucketFilter === chip.id;
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          onClick={() => setBucketFilter(chip.id)}
                          className={cx(
                            'cursor-pointer border px-3 py-1.5 text-caption-1-semibold transition-all duration-150',
                            active
                              ? 'border-portal-active bg-portal-active text-portal-navy-foreground shadow-2xs'
                              : 'border-border-button-default bg-background-secondary-default text-text-secondary hover:border-portal-active hover:text-text-primary',
                          )}
                        >
                          {chip.label} ({chip.count})
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2">
                    {hasRegisterFilters ? (
                      <Button size="xs" variant="ghost" leadingIcon={RiRestartLine} onClick={resetRegisterFilters}>
                        Reset
                      </Button>
                    ) : null}
                    <Button size="xs" variant="secondary" leadingIcon={RiDownloadLine} onClick={exportCsv}>
                      CSV
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 border-t border-separator-border pt-3 sm:grid-cols-3">
                  <SearchField
                    aria-label="Search register"
                    placeholder="Search scheme, order no, block…"
                    value={search}
                    onChange={setSearch}
                    onClear={() => setSearch('')}
                    shape="rounded"
                  />
                  <Select aria-label="Filter by block" selectedKey={blockFilter} onSelectionChange={(k) => setBlockFilter(String(k))}>
                    <SelectItem id="ALL">All blocks</SelectItem>
                    {data.masterOptions.blocks.map((b) => (
                      <SelectItem key={b.id} id={b.name}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </Select>
                  <Select aria-label="Filter by sector" selectedKey={sectorFilter} onSelectionChange={(k) => setSectorFilter(String(k))}>
                    <SelectItem id="ALL">All sectors</SelectItem>
                    {Object.entries(SECTOR_META).map(([key, meta]) => (
                      <SelectItem key={key} id={key}>
                        {meta.label}
                      </SelectItem>
                    ))}
                  </Select>
                </div>
              </div>
            </SurfaceCard>

            {/* Clean, Scannable Table */}
            {filteredRegister.length === 0 ? (
              <EmptyStateCard
                title="No schemes match these filters"
                description="Reset filters or add prior-year records under Past Years & Docs."
                action={
                  hasRegisterFilters ? (
                    <Button size="small" variant="primary" onClick={resetRegisterFilters}>
                      Reset filters
                    </Button>
                  ) : null
                }
              />
            ) : (
              <SimpleTable
                ariaLabel="CSR Master Register"
                headers={['Scheme', 'Stage', 'Block', 'Sanction', 'Sanctioned', 'Spent', 'Progress']}
              >
                {pagedRegister.items.map((r) => (
                  <SimpleRow key={r.id}>
                    <SimpleCell>
                      <Link
                        href={`/admin/projects/${r.id}`}
                        className="inline-flex items-center gap-1 font-medium text-text-primary transition-colors group-hover:text-portal-active hover:underline"
                      >
                        <span className="line-clamp-1">{r.title}</span>
                        <RiArrowRightUpLine className="size-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                      </Link>
                      <div className="mt-0.5 text-caption-1-regular text-text-tertiary">
                        <span className="font-mono">{r.referenceNumber}</span>
                        <span> · {SECTOR_META[r.sector].label}</span>
                        {r.financialYear ? <span> · FY {r.financialYear}</span> : null}
                      </div>
                    </SimpleCell>
                    <SimpleCell>
                      <ToneChip tone={BUCKET_TONES[r.bucket]} label={BUCKET_LABELS[r.bucket]} />
                    </SimpleCell>
                    <SimpleCell>
                      <div className="text-body-2-medium text-text-primary">{r.blockName}</div>
                      <div className="text-caption-1-regular text-text-tertiary">{r.departmentName}</div>
                    </SimpleCell>
                    <SimpleCell>
                      <div className="font-mono text-caption-1-medium text-text-primary">{r.approvalReference ?? '—'}</div>
                      {r.sanctionLetterDate ? (
                        <div className="text-caption-1-regular text-text-tertiary">{formatDate(r.sanctionLetterDate)}</div>
                      ) : null}
                    </SimpleCell>
                    <SimpleCell align="end" className="font-mono font-medium tabular-nums">
                      {formatINRCompact(r.sanctionedAmount)}
                    </SimpleCell>
                    <SimpleCell align="end" className="font-mono text-portal-kpi-accent tabular-nums">
                      {formatINRCompact(r.expenditureVerified)}
                    </SimpleCell>
                    <SimpleCell>
                      <div className="flex min-w-[92px] items-center gap-2">
                        <ProgressBar
                          label={`${r.title} progress`}
                          isLabelHidden
                          value={r.physicalPercent}
                          tone={r.bucket === 'DELAYED' ? 'warning' : 'success'}
                        />
                        <span className="font-mono text-caption-1-semibold tabular-nums">{r.physicalPercent}%</span>
                      </div>
                    </SimpleCell>
                  </SimpleRow>
                ))}
              </SimpleTable>
            )}
            {filteredRegister.length > 0 ? (
              <ListPagination
                page={pagedRegister.page}
                totalPages={pagedRegister.totalPages}
                total={pagedRegister.total}
                pageSize={pagedRegister.pageSize}
                onChange={pagedRegister.setPage}
              />
            ) : null}
          </div>
        </TabPanel>

        <TabPanel id="industries">
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <KpiTile label="Registered Industries" value={data.industryOverview.length} definition="Corporate CSR entities" />
              <KpiTile label="Verified Financials" value={`${verifiedIndustriesCount} / ${data.industryOverview.length}`} definition="§135 inputs checked" />
              <KpiTile label="2% Obligation" value={formatINRCompact(totalStatutoryObligation)} definition="Avg. net-profit basis" />
              <KpiTile label="District Commitments" value={formatINRCompact(totalDistrictCommit)} definition="MoUs & direct deposits" />
            </div>

            <SurfaceCard
              title="Industries Operating in Ramgarh"
              subtitle="Statutory 2% CSR obligation is calculated on 3-year average net profit under Companies Act §135."
              action={
                <div className="w-full sm:w-64">
                  <SearchField
                    aria-label="Search industries"
                    placeholder="Search company or CIN…"
                    value={industrySearch}
                    onChange={setIndustrySearch}
                    onClear={() => setIndustrySearch('')}
                    shape="rounded"
                  />
                </div>
              }
            >
              {filteredIndustries.length === 0 ? (
                <EmptyStateCard
                  title={data.industryOverview.length === 0 ? 'No industrial partners registered' : 'No matching industries'}
                  description={data.industryOverview.length === 0 ? 'Corporate CSR entities appear here once registered.' : 'Clear the search box to see all companies.'}
                />
              ) : (
                <SimpleTable
                  ariaLabel="Industry CSR obligation overview"
                  headers={['Industry / CIN', 'Turnover', 'Avg Net Profit', '2% Obligation', 'Commitment', 'Spent', 'Status']}
                >
                  {pagedIndustries.items.map((ind) => (
                    <SimpleRow key={ind.id}>
                      <SimpleCell>
                        <div className="flex items-center gap-2 font-medium text-text-primary">
                          <RiBuilding2Line className="size-4 shrink-0 text-portal-active" aria-hidden="true" />
                          <Link href={`/admin/corporates/${ind.id}`} className="transition-colors hover:text-portal-active hover:underline">
                            {ind.legalName}
                          </Link>
                        </div>
                        <div className="mt-0.5 font-mono text-caption-1-regular text-text-tertiary">
                          {ind.cin ?? '—'} {ind.financialDataYear ? `· FY ${ind.financialDataYear}` : ''}
                        </div>
                      </SimpleCell>
                      <SimpleCell align="end" className="font-mono tabular-nums text-text-secondary">
                        {ind.annualTurnover !== null ? formatINRCompact(ind.annualTurnover) : '—'}
                      </SimpleCell>
                      <SimpleCell align="end" className="font-mono tabular-nums text-text-secondary">
                        {ind.averageNetProfit !== null ? formatINRCompact(ind.averageNetProfit) : '—'}
                      </SimpleCell>
                      <SimpleCell align="end" className="font-mono font-semibold tabular-nums">
                        {ind.statutoryCsrObligation !== null ? formatINRCompact(ind.statutoryCsrObligation) : '—'}
                      </SimpleCell>
                      <SimpleCell align="end" className="font-mono tabular-nums">
                        {formatINRCompact(ind.districtCommitments)}
                      </SimpleCell>
                      <SimpleCell align="end" className="font-mono text-portal-kpi-accent tabular-nums">
                        {formatINRCompact(ind.actualExpenditure)}
                      </SimpleCell>
                      <SimpleCell align="end">
                        <div className="flex items-center justify-end gap-2">
                          <ToneChip
                            tone={ind.financialDataVerified ? 'success' : 'warning'}
                            label={ind.financialDataVerified ? 'Verified' : 'Pending'}
                          />
                          {canEditIndustries ? (
                            <Button
                              size="xs"
                              variant="ghost"
                              leadingIcon={RiEditLine}
                              onClick={() => openIndustryEdit(ind)}
                            >
                              Edit
                            </Button>
                          ) : null}
                        </div>
                      </SimpleCell>
                    </SimpleRow>
                  ))}
                </SimpleTable>
              )}
              {filteredIndustries.length > 0 ? (
                <ListPagination
                  page={pagedIndustries.page}
                  totalPages={pagedIndustries.totalPages}
                  total={pagedIndustries.total}
                  pageSize={pagedIndustries.pageSize}
                  onChange={pagedIndustries.setPage}
                />
              ) : null}
            </SurfaceCard>
          </div>
        </TabPanel>
      </Tabs>

      {/* Clean Slide/Modal Editor for Industry Financials */}
      <Modal
        isOpen={Boolean(editingOrg && canEditIndustries)}
        onOpenChange={(open) => !open && setEditingOrgId(null)}
        size="lg"
        isDismissable
      >
        {editingOrg ? (
          <>
            <ModalHeader
              title={`Update Financials · ${editingOrg.legalName}`}
              description="Enter 3-year average net profit to auto-compute the statutory 2% CSR obligation."
            />
            <ModalBody>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input label="Financial year" value={finYear} onChange={setFinYear} placeholder="2025-26" isRequired />
                <Input label="Annual turnover (₹)" type="number" value={turnover} onChange={setTurnover} />
                <Input label="3-yr avg net profit (₹)" type="number" value={netProfit} onChange={setNetProfit} />
                <Input
                  label="Statutory 2% CSR (₹, optional override)"
                  type="number"
                  value={obligation}
                  onChange={setObligation}
                  placeholder={netProfit ? String(Math.round(Number(netProfit) * 0.02)) : 'Auto 2% of net profit'}
                />
              </div>
              {netProfit && Number(netProfit) > 0 && !obligation ? (
                <p className="mt-3 text-body-2-medium text-portal-kpi-accent">
                  Auto-computed 2% statutory CSR obligation: {formatINRCompact(Math.round(Number(netProfit) * 0.02))}
                </p>
              ) : null}
            </ModalBody>
            <ModalFooter>
              <div className="flex w-full justify-end gap-2">
                <Button variant="ghost" onClick={() => setEditingOrgId(null)}>
                  Cancel
                </Button>
                <Button variant="primary" leadingIcon={RiCheckLine} disabled={isPending} onClick={saveIndustryFin}>
                  {isPending ? 'Saving…' : 'Save & Verify'}
                </Button>
              </div>
            </ModalFooter>
          </>
        ) : null}
      </Modal>
    </div>
  );
}
