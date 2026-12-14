'use client';

import {useEffect, useMemo, useState} from 'react';
import Link from 'next/link';
import {RiBuilding2Line, RiCheckLine, RiDownloadLine, RiEditLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {SearchField} from '@/components/base/search-field/search-field';
import {Select, SelectItem} from '@/components/base/select/select';
import {Tab, TabList, TabPanel, Tabs} from '@/components/base/tabs/tabs';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {AlertBanner, EmptyStateCard, KpiTile, ProjectStatusBadge, SurfaceCard, ToneChip} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {SECTOR_META, formatDate, formatINRCompact} from '@/lib/format';
import {recordIndustryFinancialsAction} from '@/server/actions/dc';
import type {DcExecutiveData, MasterRegisterBucket} from '@/server/services/dc-dashboard';

const BUCKET_LABELS: Record<MasterRegisterBucket, string> = {
  SANCTIONED_NOT_STARTED: 'Sanctioned — Not Started',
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

  // Master Register filter state
  const [bucketFilter, setBucketFilter] = useState<MasterRegisterBucket | 'ALL'>(initialBucket ?? 'ALL');
  const [blockFilter, setBlockFilter] = useState<string>(initialBlock || 'ALL');
  const [sectorFilter, setSectorFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [industrySearch, setIndustrySearch] = useState('');

  useEffect(() => {
    setSelectedTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setBucketFilter(initialBucket ?? 'ALL');
  }, [initialBucket]);

  useEffect(() => {
    setBlockFilter(initialBlock || 'ALL');
  }, [initialBlock]);

  // Industry financial editor state
  const [editingOrgId, setEditingOrgId] = useState<string | null>(null);
  const [finYear, setFinYear] = useState('2025-26');
  const [turnover, setTurnover] = useState('');
  const [netProfit, setNetProfit] = useState('');
  const [obligation, setObligation] = useState('');
  const [verified, setVerified] = useState(true);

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

  function openIndustryEdit(row: DcExecutiveData['industryOverview'][number]) {
    setEditingOrgId(row.id);
    setFinYear(row.financialDataYear ?? '2025-26');
    setTurnover(row.annualTurnover !== null ? String(row.annualTurnover) : '');
    setNetProfit(row.averageNetProfit !== null ? String(row.averageNetProfit) : '');
    setObligation(row.statutoryCsrObligation !== null ? String(row.statutoryCsrObligation) : '');
    setVerified(true);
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
          verified,
        }),
      {onSuccess: () => setEditingOrgId(null)},
    );
  }

  function exportCsv() {
    const header = [
      'Reference',
      'Project Title',
      'Register Status',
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
    const blob = new Blob([lines.join('\n')], {type: 'text/csv;charset=utf-8;'});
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
          <div className="flex flex-col gap-4">
            <SurfaceCard tone="muted" padding="md">
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="small"
                      variant={bucketFilter === 'ALL' ? 'primary' : 'secondary'}
                      onClick={() => setBucketFilter('ALL')}
                    >
                      {`All (${data.masterRegister.length})`}
                    </Button>
                    {(Object.keys(BUCKET_LABELS) as MasterRegisterBucket[]).map((key) => {
                      const count = data.masterRegister.filter((r) => r.bucket === key).length;
                      return (
                        <Button
                          key={key}
                          size="small"
                          variant={bucketFilter === key ? 'primary' : 'secondary'}
                          onClick={() => setBucketFilter(key)}
                        >
                          {`${BUCKET_LABELS[key]} (${count})`}
                        </Button>
                      );
                    })}
                  </div>
                  <Button size="small" variant="secondary" leadingIcon={RiDownloadLine} onClick={exportCsv}>
                    Export CSV
                  </Button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <SearchField aria-label="Search register" placeholder="Search scheme, order no, block…" value={search} onChange={setSearch} />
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

            {filteredRegister.length === 0 ? (
              <EmptyStateCard title="No schemes match these filters" description="Clear filters or onboard prior-year works under Past Years & Docs." />
            ) : (
              <SimpleTable
                ariaLabel="CSR Master Register"
                headers={['Scheme', 'Category', 'Block & Dept', 'Sanction Ref', 'Sanctioned', 'Verified Exp', 'Physical']}
              >
                {filteredRegister.map((r) => (
                  <SimpleRow key={r.id}>
                    <SimpleCell>
                      <Link href={`/admin/projects/${r.id}`} className="font-medium text-text-primary hover:text-accent-600 hover:underline">
                        {r.title}
                      </Link>
                      <div className="flex flex-wrap items-center gap-1.5 text-caption-1-regular text-text-tertiary">
                        <span>{r.referenceNumber}</span>
                        <span>· {SECTOR_META[r.sector].label}</span>
                        {r.financialYear ? <ToneChip tone="neutral" label={`FY ${r.financialYear}`} /> : null}
                        {r.isHistorical ? <ToneChip tone="info" label="Legacy" /> : null}
                      </div>
                    </SimpleCell>
                    <SimpleCell>
                      <div className="flex flex-col gap-1">
                        <ToneChip tone={BUCKET_TONES[r.bucket]} label={BUCKET_LABELS[r.bucket]} />
                        <ProjectStatusBadge status={r.status} />
                      </div>
                    </SimpleCell>
                    <SimpleCell>
                      <div>{r.blockName}</div>
                      <div className="text-caption-1-regular text-text-tertiary">{r.departmentName}</div>
                    </SimpleCell>
                    <SimpleCell>
                      <div>{r.approvalReference ?? '—'}</div>
                      <div className="text-caption-1-regular text-text-tertiary">
                        {r.sanctionLetterDate ? formatDate(r.sanctionLetterDate) : ''}
                      </div>
                    </SimpleCell>
                    <SimpleCell align="end">{formatINRCompact(r.sanctionedAmount)}</SimpleCell>
                    <SimpleCell align="end">{formatINRCompact(r.expenditureVerified)}</SimpleCell>
                    <SimpleCell align="end">
                      <span className="font-semibold tabular-nums">{r.physicalPercent}%</span>
                    </SimpleCell>
                  </SimpleRow>
                ))}
              </SimpleTable>
            )}
          </div>
        </TabPanel>

        <TabPanel id="industries">
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <KpiTile label="Industries Registered" value={data.industryOverview.length} definition="Corporate entities on portal" />
              <KpiTile label="Verified Financials" value={`${verifiedIndustriesCount} / ${data.industryOverview.length}`} definition="District-checked §135 inputs" />
              <KpiTile label="Computed 2% Obligation" value={formatINRCompact(totalStatutoryObligation)} definition="Net-profit statutory basis" />
              <KpiTile label="District Commitments" value={formatINRCompact(totalDistrictCommit)} definition="MoUs + direct deposits" />
            </div>

            <AlertBanner
              tone="info"
              title="Statutory CSR Liability Clarification (Companies Act §135)"
              description="Statutory 2% CSR obligation is computed on the applicable 3-year average net-profit basis, not turnover alone. Update figures once verified financial inputs are supplied by district administration."
            />

            {editingOrg && canEditIndustries ? (
              <SurfaceCard
                title={`Update Verified Financial Inputs · ${editingOrg.legalName}`}
                subtitle="Enter net profit to auto-compute statutory 2% CSR obligation, or specify the verified statutory figure."
                tone="muted"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Input label="Financial year" value={finYear} onChange={setFinYear} placeholder="2025-26" isRequired />
                  <Input label="Annual turnover (₹)" type="number" value={turnover} onChange={setTurnover} />
                  <Input label="3-yr avg net profit (₹)" type="number" value={netProfit} onChange={setNetProfit} />
                  <Input
                    label="Statutory 2% CSR obligation (₹, optional override)"
                    type="number"
                    value={obligation}
                    onChange={setObligation}
                    placeholder={netProfit ? String(Math.round(Number(netProfit) * 0.02)) : 'Auto 2% of net profit'}
                  />
                </div>
                {netProfit && Number(netProfit) > 0 && !obligation ? (
                  <p className="mt-2 text-caption-1-medium text-accent-600">
                    Auto-calculated 2% statutory obligation: {formatINRCompact(Math.round(Number(netProfit) * 0.02))}
                  </p>
                ) : null}
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button variant="primary" leadingIcon={RiCheckLine} disabled={isPending} onClick={saveIndustryFin}>
                    {isPending ? 'Saving…' : 'Save & Mark District Verified'}
                  </Button>
                  <Button variant="ghost" onClick={() => setEditingOrgId(null)}>
                    Cancel
                  </Button>
                </div>
              </SurfaceCard>
            ) : null}

            <SurfaceCard
              title="Industries Operating in Ramgarh"
              subtitle="Turnover, net-profit statutory obligation, district CSR commitments, and actual expenditure."
              action={
                <div className="w-full sm:w-64">
                  <SearchField
                    aria-label="Search industries"
                    placeholder="Search industry or CIN…"
                    value={industrySearch}
                    onChange={setIndustrySearch}
                  />
                </div>
              }
            >
              {filteredIndustries.length === 0 ? (
                <EmptyStateCard
                  title={data.industryOverview.length === 0 ? 'No industrial partners registered' : 'No matching industries'}
                  description={data.industryOverview.length === 0 ? 'Registered corporate CSR entities appear here.' : 'Clear the search box to see all registered industries.'}
                />
              ) : (
                <SimpleTable
                  ariaLabel="Industry CSR obligation overview"
                  headers={['Industry / CIN', 'Turnover', 'Avg Net Profit', '2% CSR Obligation', 'District Commitment', 'Actual Exp.', 'Verification']}
                >
                  {filteredIndustries.map((ind) => (
                    <SimpleRow key={ind.id}>
                      <SimpleCell>
                        <div className="flex items-center gap-1.5 font-medium text-text-primary">
                          <RiBuilding2Line className="size-4 shrink-0 text-foreground-icon-tertiary" aria-hidden="true" />
                          <Link href={`/admin/corporates/${ind.id}`} className="hover:text-accent-600 hover:underline">
                            {ind.legalName}
                          </Link>
                        </div>
                        <div className="text-caption-1-regular text-text-tertiary">
                          {ind.cin ?? 'CIN pending'} {ind.financialDataYear ? `· FY ${ind.financialDataYear}` : ''}
                        </div>
                      </SimpleCell>
                      <SimpleCell align="end">{ind.annualTurnover !== null ? formatINRCompact(ind.annualTurnover) : 'Pending input'}</SimpleCell>
                      <SimpleCell align="end">{ind.averageNetProfit !== null ? formatINRCompact(ind.averageNetProfit) : 'Pending input'}</SimpleCell>
                      <SimpleCell align="end">
                        {ind.statutoryCsrObligation !== null ? (
                          <span className="font-semibold tabular-nums">{formatINRCompact(ind.statutoryCsrObligation)}</span>
                        ) : (
                          <span className="text-caption-1-regular text-text-tertiary">Needs net profit</span>
                        )}
                      </SimpleCell>
                      <SimpleCell align="end">{formatINRCompact(ind.districtCommitments)}</SimpleCell>
                      <SimpleCell align="end">{formatINRCompact(ind.actualExpenditure)}</SimpleCell>
                      <SimpleCell align="end">
                        <div className="flex flex-col items-end gap-1">
                          <ToneChip
                            tone={ind.financialDataVerified ? 'success' : 'warning'}
                            label={ind.financialDataVerified ? 'Admin verified' : 'Awaiting financial input'}
                          />
                          {canEditIndustries ? (
                            <Button size="small" variant="ghost" leadingIcon={RiEditLine} onClick={() => openIndustryEdit(ind)}>
                              Update financials
                            </Button>
                          ) : null}
                        </div>
                      </SimpleCell>
                    </SimpleRow>
                  ))}
                </SimpleTable>
              )}
            </SurfaceCard>
          </div>
        </TabPanel>
      </Tabs>
    </div>
  );
}
