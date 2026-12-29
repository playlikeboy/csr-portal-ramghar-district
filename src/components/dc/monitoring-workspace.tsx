'use client';

import {useRef, useState} from 'react';
import Link from 'next/link';
import {RiCheckDoubleLine, RiDownloadLine, RiFileTextLine, RiImageLine, RiReplyLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Tab, TabList, TabPanel, Tabs} from '@/components/base/tabs/tabs';
import {Textarea} from '@/components/base/textarea/textarea';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {AlertBanner, EmptyStateCard, KpiTile, ProjectStatusBadge, SurfaceCard, ToneChip} from '@/components/ui/common';
import {ListPagination, usePagedList} from '@/components/ui/list-pagination';
import {ProgressBar} from '@/components/ui/progress';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {SECTOR_META, formatDate, formatINRCompact, formatINRDifference, todayIST} from '@/lib/format';
import {oneOf, useUrlChoice} from '@/lib/use-url-choice';
import {dcSanctionDecisionAction} from '@/server/actions/dc';
import type {DcExecutiveData} from '@/server/services/dc-dashboard';

const TABS = ['post-sanction', 'pre-sanction'] as const;
type MonitoringTab = (typeof TABS)[number];

export function MonitoringWorkspace({
  data,
  initialSelectedId = null,
  canSanction,
}: {
  data: DcExecutiveData;
  initialSelectedId?: string | null;
  canSanction: boolean;
}) {
  const {run, isPending, error} = useActionRunner();
  const pagedPost = usePagedList(data.postSanctionSchemes, 20);
  const pagedPre = usePagedList(data.preSanctionPipeline, 20);
  const [selectedTab, setSelectedTab] = useUrlChoice<MonitoringTab>('tab', 'post-sanction', oneOf(TABS));
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId);
  const [prevInitialSelectedId, setPrevInitialSelectedId] = useState(initialSelectedId);
  if (prevInitialSelectedId !== initialSelectedId) {
    setPrevInitialSelectedId(initialSelectedId);
    if (initialSelectedId) setSelectedId(initialSelectedId);
  }
  const [decision, setDecision] = useState<'approve_for_listing' | 'request_changes'>('approve_for_listing');
  const [orderRef, setOrderRef] = useState('');
  const [sanctionDate, setSanctionDate] = useState(todayIST());
  const [reason, setReason] = useState('');
  const decisionCardRef = useRef<HTMLDivElement>(null);

  const selectForDecision = (id: string) => {
    setSelectedId(id);
    requestAnimationFrame(() => {
      decisionCardRef.current?.scrollIntoView({behavior: 'smooth', block: 'nearest'});
    });
  };

  const selectedProposal = data.preSanctionPipeline.find((p) => p.id === selectedId) ?? null;
  const avgPhysical = data.postSanctionSchemes.length
    ? Math.round(data.postSanctionSchemes.reduce((s, x) => s + x.physicalPercent, 0) / data.postSanctionSchemes.length)
    : 0;
  const delayedCount = data.postSanctionSchemes.filter((x) => x.bucket === 'DELAYED').length;
  const awaitingApproval = data.preSanctionPipeline.filter((p) => p.status === 'RECOMMENDED').length;

  async function submitDecision() {
    if (!selectedProposal) return;
    await run(
      () =>
        dcSanctionDecisionAction({
          projectId: selectedProposal.id,
          decision,
          reference: orderRef,
          sanctionLetterDate: sanctionDate,
          reason,
        }),
      {
        onSuccess: () => {
          setSelectedId(null);
          setOrderRef('');
          setReason('');
        },
      },
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {error ? <AlertBanner tone="danger" title={error} /> : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile label="Active Sanctioned" value={data.postSanctionSchemes.length} definition="Under post-sanction tracking" />
        <KpiTile label="Avg. Progress" value={`${avgPhysical}%`} definition="Physical completion" />
        <KpiTile label="Delayed Works" value={delayedCount} definition="Flagged for review" />
        <KpiTile label="Awaiting approval" value={awaitingApproval} definition={`of ${data.preSanctionPipeline.length} in pipeline`} />
      </div>

      <Tabs
        selectedKey={selectedTab}
        onSelectionChange={(k) => setSelectedTab(String(k) as MonitoringTab)}
      >
        <TabList
          aria-label="Sanction and implementation monitoring"
          className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <Tab id="post-sanction" count={data.postSanctionSchemes.length}>Sanctioned</Tab>
          <Tab id="pre-sanction" count={data.preSanctionPipeline.length}>Proposals</Tab>
        </TabList>

        <TabPanel id="post-sanction">
          <SurfaceCard
            title="Work and money progress"
          >
            {data.postSanctionSchemes.length === 0 ? (
              <EmptyStateCard title="No sanctioned projects yet" />
            ) : (
              <SimpleTable
                ariaLabel="Post-sanction schemes"
                headers={['Scheme & Sanction Letter', 'Status', 'Physical Progress', 'Financial Position', 'Site Evidence']}
              >
                {pagedPost.items.map((s) => (
                  <SimpleRow key={s.id}>
                    <SimpleCell>
                      <Link href={`/admin/projects/${s.id}`} className="font-medium text-text-primary hover:text-accent-600 hover:underline">
                        {s.title}
                      </Link>
                      <div className="text-caption-1-regular text-text-tertiary">
                        {s.referenceNumber} · {s.blockName} · {s.departmentName}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-caption-1-medium text-text-secondary">
                        <RiFileTextLine className="size-3.5" aria-hidden="true" />
                        <span>{s.approvalReference ? `Sanction: ${s.approvalReference}` : 'Sanction order pending number'}</span>
                        {s.sanctionLetterDate ? <span>({formatDate(s.sanctionLetterDate)})</span> : null}
                      </div>
                    </SimpleCell>
                    <SimpleCell>
                      <div className="flex flex-col gap-1">
                        <ProjectStatusBadge status={s.status} />
                        {s.financialYear ? <ToneChip tone="neutral" label={`FY ${s.financialYear}`} /> : null}
                      </div>
                    </SimpleCell>
                    <SimpleCell>
                      <div className="flex min-w-[150px] flex-col gap-1">
                        <div className="flex items-center justify-between text-caption-1-semibold text-text-primary tabular-nums">
                          <span>{s.physicalPercent}%</span>
                          <span className="text-text-tertiary">
                            {s.completedMilestones}/{s.milestoneCount} milestones
                          </span>
                        </div>
                        <ProgressBar
                          label={`${s.title} physical progress`}
                          isLabelHidden
                          value={s.physicalPercent}
                          tone={s.bucket === 'DELAYED' ? 'warning' : 'success'}
                        />
                        {s.latestMilestone ? (
                          <span className="truncate text-caption-1-regular text-text-tertiary">{s.latestMilestone.title}</span>
                        ) : null}
                      </div>
                    </SimpleCell>
                    <SimpleCell>
                      <div className="flex flex-col gap-0.5 text-caption-1-regular tabular-nums">
                        <div>
                          Sanctioned: <span className="font-semibold text-text-primary">{formatINRCompact(s.approvedBudget)}</span>
                        </div>
                        <div className="text-text-secondary">Released: {formatINRCompact(s.fundsReleased)}</div>
                        <div className="text-text-secondary">Yet to release: {formatINRDifference(s.approvedBudget, s.fundsReleased)}</div>
                        <div className="text-text-secondary">Exp verified: {formatINRCompact(s.expenditureVerified)}</div>
                      </div>
                    </SimpleCell>
                    <SimpleCell>
                      <div className="flex flex-col gap-1">
                        {s.latestSiteDoc ? (
                          <a
                            href={`/api/documents/${s.latestSiteDoc.id}`}
                            className="inline-flex items-center gap-1 text-caption-1-medium text-accent-600 hover:underline"
                          >
                            <RiImageLine className="size-3.5 shrink-0" aria-hidden="true" />
                            <span className="max-w-[140px] truncate">{s.latestSiteDoc.title}</span>
                          </a>
                        ) : (
                          <span className="text-caption-1-regular text-text-tertiary">No photo uploaded</span>
                        )}
                        {s.sanctionDoc ? (
                          <a
                            href={`/api/documents/${s.sanctionDoc.id}`}
                            className="inline-flex items-center gap-1 text-caption-1-regular text-text-secondary hover:underline"
                          >
                            <RiDownloadLine className="size-3.5 shrink-0" aria-hidden="true" />
                            <span>Sanction letter</span>
                          </a>
                        ) : null}
                      </div>
                    </SimpleCell>
                  </SimpleRow>
                ))}
              </SimpleTable>
            )}
            {data.postSanctionSchemes.length > 0 ? (
              <ListPagination
                page={pagedPost.page}
                totalPages={pagedPost.totalPages}
                total={pagedPost.total}
                pageSize={pagedPost.pageSize}
                onChange={pagedPost.setPage}
              />
            ) : null}
          </SurfaceCard>
        </TabPanel>

        <TabPanel id="pre-sanction">
          <div className="flex flex-col gap-5">
            <div ref={decisionCardRef}>
            {selectedProposal && canSanction ? (
              <SurfaceCard
                title={`Approve or return · ${selectedProposal.referenceNumber}`}
                subtitle={selectedProposal.title}
                tone="muted"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="small"
                      variant={decision === 'approve_for_listing' ? 'primary' : 'secondary'}
                      leadingIcon={RiCheckDoubleLine}
                      onClick={() => setDecision('approve_for_listing')}
                    >
                      Approve
                    </Button>
                    <Button
                      size="small"
                      variant={decision === 'request_changes' ? 'primary' : 'secondary'}
                      leadingIcon={RiReplyLine}
                      onClick={() => setDecision('request_changes')}
                    >
                      Return for changes
                    </Button>
                  </div>
                  {decision === 'approve_for_listing' ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <Input
                        label="Approval order no."
                        value={orderRef}
                        onChange={setOrderRef}
                        placeholder="e.g. DC-RGH/CSR/2026/114"
                        isRequired
                      />
                      <Input label="Order date" type="date" value={sanctionDate} onChange={setSanctionDate} />
                    </div>
                  ) : null}
                  <Textarea label="Remarks" value={reason} onChange={setReason} rows={2} isRequired />
                  <div className="flex flex-wrap gap-2">
                    <Button variant="primary" disabled={isPending} onClick={submitDecision}>
                      {isPending ? 'Saving…' : 'Save decision'}
                    </Button>
                    <Button variant="ghost" onClick={() => setSelectedId(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              </SurfaceCard>
            ) : null}
            </div>

            <SurfaceCard
              title="Proposals"
            >
              {data.preSanctionPipeline.length === 0 ? (
                <EmptyStateCard title="No proposal is waiting" />
              ) : (
                <SimpleTable ariaLabel="Pre-sanction pendency" headers={['Proposal', 'Stage', 'Budget', 'Days Pending', 'Action']}>
                  {pagedPre.items.map((p) => (
                    <SimpleRow key={p.id}>
                      <SimpleCell>
                        <Link href={`/admin/projects/${p.id}`} className="font-medium text-text-primary hover:text-accent-600 hover:underline">
                          {p.title}
                        </Link>
                        <div className="text-caption-1-regular text-text-tertiary">
                          {p.referenceNumber} · {p.departmentName} · {p.blockName} · {SECTOR_META[p.sector].label}
                        </div>
                      </SimpleCell>
                      <SimpleCell>
                        <ToneChip tone={p.status === 'RECOMMENDED' ? 'warning' : 'neutral'} label={p.stageLabel} />
                      </SimpleCell>
                      <SimpleCell align="end">{formatINRCompact(p.estimatedBudget)}</SimpleCell>
                      <SimpleCell align="end">
                        <ToneChip tone={p.daysPending > 14 ? 'danger' : 'neutral'} label={`${p.daysPending} days`} />
                      </SimpleCell>
                      <SimpleCell align="end">
                        {p.status === 'RECOMMENDED' && canSanction ? (
                          <Button size="small" variant="primary" onClick={() => selectForDecision(p.id)}>
                            Decide
                          </Button>
                        ) : (
                          <Link href={`/admin/projects/${p.id}`} className="text-caption-1-medium text-accent-600 hover:underline">
                            Open file
                          </Link>
                        )}
                      </SimpleCell>
                    </SimpleRow>
                  ))}
                </SimpleTable>
              )}
              {data.preSanctionPipeline.length > 0 ? (
                <ListPagination
                  page={pagedPre.page}
                  totalPages={pagedPre.totalPages}
                  total={pagedPre.total}
                  pageSize={pagedPre.pageSize}
                  onChange={pagedPre.setPage}
                />
              ) : null}
            </SurfaceCard>
          </div>
        </TabPanel>
      </Tabs>
    </div>
  );
}
