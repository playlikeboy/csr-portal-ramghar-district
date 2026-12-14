import type {Metadata} from 'next';
import Link from 'next/link';
import {
  RiAddCircleLine,
  RiArrowRightLine,
  RiBankLine,
  RiBuilding2Line,
  RiCheckboxCircleLine,
  RiFileHistoryLine,
  RiFileList3Line,
  RiFundsLine,
  RiPercentLine,
  RiShieldCheckLine,
} from '@remixicon/react';
import {ButtonLink} from '@/components/base/buttons/button';
import {DcSubNav} from '@/components/dc/dc-sub-nav';
import {DemoStrip} from '@/components/shell/demo-strip';
import {AlertBanner, EmptyStateCard, KpiTile, PageHeader, SurfaceCard, ToneChip} from '@/components/ui/common';
import {ProgressBar} from '@/components/ui/progress';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {SECTOR_META, formatINRCompact, formatNumber} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {isDemoMode} from '@/server/env';
import {can} from '@/server/rbac';
import {getDcExecutiveData} from '@/server/services/dc-dashboard';
import {cx} from '@/utils/cx';

export const metadata: Metadata = {title: 'DC Executive Overview'};

function BirdEyeTile({
  label,
  value,
  hint,
  href,
  icon: Icon,
  emphasis = 'default',
}: {
  label: string;
  value: string;
  hint: string;
  href: string;
  icon: typeof RiBankLine;
  emphasis?: 'default' | 'accent' | 'warning';
}) {
  return (
    <Link
      href={href}
      className={cx(
        'group flex flex-col justify-between gap-2 rounded-3xl border p-4 shadow-2xs transition-colors hover:bg-background-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
        emphasis === 'accent'
          ? 'border-accent-500/60 bg-background-primary-default'
          : emphasis === 'warning'
            ? 'border-border-button-default bg-status-orange-background/25'
            : 'border-border-button-default bg-background-primary-default',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-body-2-medium text-text-secondary">{label}</span>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-background-secondary-default text-accent-600">
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <div className="flex flex-col gap-1">
        <span className="font-mono text-title-1-semibold text-text-primary tabular-nums">{value}</span>
        <span className="line-clamp-2 text-caption-1-regular text-text-tertiary">{hint}</span>
      </div>
    </Link>
  );
}

function FilterChipLink({
  href,
  label,
  count,
  tone = 'neutral',
}: {
  href: string;
  label: string;
  count: number;
  tone?: 'neutral' | 'info' | 'warning' | 'danger' | 'success';
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 rounded-full border border-border-button-default bg-background-primary-default px-3.5 py-1.5 text-body-2-medium text-text-primary shadow-2xs transition-colors hover:bg-background-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
    >
      <span>{label}</span>
      <ToneChip tone={tone} label={String(count)} />
    </Link>
  );
}

export default async function DcOverviewPage() {
  const actor = await requirePageActor({workspace: 'dc', next: '/dc'});
  const data = await getDcExecutiveData();
  const pos = data.fundDashboard.position;
  const b = data.bucketCounts;
  const p = data.portfolioSummary;
  const canManageFunds = can(actor.role, 'fund.manage');
  const demo = isDemoMode();
  const mfaNotice = !actor.mfaEnabled;

  const verifiedPct =
    p.totalExpenditureReported > 0
      ? Math.min(100, Math.round((p.totalExpenditureVerified / p.totalExpenditureReported) * 100))
      : 0;

  const verifiedIndustries = data.industryOverview.filter((i) => i.financialDataVerified).length;
  const totalObligation = data.industryOverview.reduce((s, i) => s + (i.statutoryCsrObligation ?? 0), 0);
  const totalDistrictCommits = data.industryOverview.reduce((s, i) => s + i.districtCommitments, 0);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
      {demo ? <DemoStrip /> : null}

      <PageHeader
        title="DC Executive CSR Overview"
        description="Bird’s-eye district position across bank receipts, remaining sanctions balance, and scheme execution."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canManageFunds ? (
              <>
                <ButtonLink href="/dc/funds?tab=receipts#direct-deposit" size="small" variant="primary" leadingIcon={RiAddCircleLine}>
                  Add company fund
                </ButtonLink>
                <ButtonLink href="/dc/funds?tab=receipts#bank-interest" size="small" variant="secondary" leadingIcon={RiPercentLine}>
                  Add bank interest
                </ButtonLink>
                <ButtonLink href="/dc/legacy" size="small" variant="secondary" leadingIcon={RiFileHistoryLine}>
                  Add past years data
                </ButtonLink>
              </>
            ) : (
              <ButtonLink href="/dc/funds" size="small" variant="secondary" leadingIcon={RiFundsLine}>
                Open fund ledger
              </ButtonLink>
            )}
          </div>
        }
      />

      <DcSubNav />

      {mfaNotice ? (
        <AlertBanner
          tone="warning"
          title="Authority MFA is recommended on your account"
          description={
            demo
              ? 'Demo mode lets you preview immediately. Before live district use, activate 6-digit authenticator MFA in My Account.'
              : 'Activate authenticator MFA immediately to secure district sanction controls.'
          }
          action={
            <ButtonLink href="/account" size="small" variant="secondary" leadingIcon={RiShieldCheckLine}>
              Configure MFA
            </ButtonLink>
          }
        />
      ) : null}

      {/* Top 4 Fund & Bank Ledger KPIs — cash receipts kept distinct from MoU commitments */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-headline-medium text-text-primary">District CSR Bank Fund Availability</h2>
          <span className="text-caption-1-regular text-text-tertiary">
            Bank receipts and interest are tracked separately from project MoU commitments
          </span>
        </div>

        {!pos ? (
          <AlertBanner
            tone="info"
            title="District CSR bank ledger not initialised yet"
            description="Set the verified opening balance and bank account details to track direct CSR receipts, monthly interest credits, and remaining balance for new sanctions."
            action={
              <ButtonLink href="/dc/funds" size="small" variant="primary" leadingIcon={RiBankLine}>
                Initialise bank ledger
              </ButtonLink>
            }
          />
        ) : null}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <BirdEyeTile
            label="Total Fund Remaining (Available)"
            value={pos ? formatINRCompact(pos.availableForAllocation) : '₹0'}
            hint={
              pos
                ? `Bank balance ${formatINRCompact(pos.bankBalance)} − unreleased ${formatINRCompact(pos.reserved)}`
                : 'Initialise ledger in Funds & Sanctions'
            }
            href="/dc/funds"
            icon={RiBankLine}
            emphasis="accent"
          />
          <BirdEyeTile
            label="Cumulative Funds Received"
            value={pos ? formatINRCompact(pos.cumulativeReceived) : '₹0'}
            hint={
              pos
                ? `Direct ${formatINRCompact(pos.companyReceipts)} · Opening/Legacy ${formatINRCompact(pos.openingBalance + pos.legacyReceipts)}`
                : 'No bank ledger deposits posted yet'
            }
            href="/dc/funds#ledger-entries"
            icon={RiFundsLine}
          />
          <BirdEyeTile
            label="Bank Interest Added"
            value={pos ? formatINRCompact(pos.interestCredits) : '₹0'}
            hint="Monthly interest synced directly into available district funds"
            href="/dc/funds?tab=receipts#bank-interest"
            icon={RiPercentLine}
          />
          <BirdEyeTile
            label="Ledger Sanctions Allocated"
            value={formatINRCompact(pos ? pos.totalAllocated : p.totalApprovedSanctions)}
            hint={`Released ${formatINRCompact(pos ? pos.totalReleased : p.totalFundsReleasedToProjects)} · ${b.pendingSanctions} awaiting DC sanction`}
            href="/dc/register"
            icon={RiFileList3Line}
            emphasis={b.pendingSanctions > 0 ? 'warning' : 'default'}
          />
        </div>
      </section>

      {/* Portfolio Sanctions & Expenditure Strip (kept separate from bank cash balance) */}
      <SurfaceCard
        title="District CSR Portfolio Commitments & Verification"
        subtitle="Project-level sanctioned outlays, partner commitments, releases, and verified expenditure (separate categories, never summed)."
        action={
          <Link href="/dc/monitoring" className="inline-flex items-center gap-1 text-body-2-medium text-accent-600 hover:underline">
            <span>Post-sanction monitoring</span>
            <RiArrowRightLine className="size-4" aria-hidden="true" />
          </Link>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <KpiTile
              label="Total Approved Sanctions"
              value={formatINRCompact(p.totalApprovedSanctions)}
              definition={`${data.postSanctionSchemes.length} sanctioned schemes`}
              tone="muted"
            />
            <KpiTile
              label="Corporate Commitments"
              value={formatINRCompact(p.totalCorporateCommitments)}
              definition="Signed MoU partner promises"
              tone="muted"
            />
            <KpiTile
              label="Funds Released to Projects"
              value={formatINRCompact(p.totalFundsReleasedToProjects)}
              definition="Reported partner disbursements"
              tone="muted"
            />
            <KpiTile
              label="Verified Expenditure"
              value={formatINRCompact(p.totalExpenditureVerified)}
              definition={`${formatINRCompact(p.totalExpenditureReported)} reported by agencies`}
              tone="muted"
            />
          </div>

          {p.totalExpenditureReported > 0 ? (
            <ProgressBar
              label="Share of reported expenditure verified against supporting proof"
              value={verifiedPct}
              tone={verifiedPct >= 75 ? 'success' : 'warning'}
              hasValueLabel
            />
          ) : null}
        </div>
      </SurfaceCard>

      {/* One-click executive filter pills */}
      <SurfaceCard title="One-Click Executive Filters" subtitle="Jump straight to works needing administrative attention." tone="muted" padding="md">
        <div className="flex flex-wrap gap-2">
          <FilterChipLink href="/dc/monitoring?tab=pre-sanction" label="Awaiting DC Sanction" count={b.pendingSanctions} tone={b.pendingSanctions > 0 ? 'warning' : 'neutral'} />
          <FilterChipLink href="/dc/register?bucket=SANCTIONED_NOT_STARTED" label="Sanctioned — Not Started" count={b.sanctionedNotStarted} tone="info" />
          <FilterChipLink href="/dc/register?bucket=IN_PROGRESS" label="In Progress" count={b.inProgress} tone="info" />
          <FilterChipLink href="/dc/register?bucket=DELAYED" label="Delayed Projects" count={b.delayed} tone={b.delayed > 0 ? 'danger' : 'neutral'} />
          <FilterChipLink href="/dc/register?bucket=COMPLETED" label="Completed" count={b.completed} tone="success" />
          <FilterChipLink href="/dc/monitoring?tab=post-sanction" label="Pending Financial / UC Review" count={b.pendingUcProjects} tone={b.pendingUcProjects > 0 ? 'warning' : 'neutral'} />
        </div>
      </SurfaceCard>

      {/* Two concise executive panels: Pre-sanction Action Queue + Block Health */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <SurfaceCard
            title="Proposals Awaiting DC Action & Pre-Sanction"
            subtitle="Track proposals from department review through CSR Cell and nodal recommendation."
            action={
              <ButtonLink href="/dc/monitoring?tab=pre-sanction" size="small" variant="secondary">
                Open pipeline
              </ButtonLink>
            }
          >
            {data.preSanctionPipeline.length === 0 ? (
              <EmptyStateCard title="No pending pre-sanction proposals" description="All submitted proposals have been decided." />
            ) : (
              <SimpleTable ariaLabel="Pre-sanction pendency" headers={['Proposal', 'Stage', 'Budget', 'Pending', 'Action']}>
                {data.preSanctionPipeline.slice(0, 6).map((item) => (
                  <SimpleRow key={item.id}>
                    <SimpleCell>
                      <Link
                        href={`/dc/monitoring?tab=pre-sanction&select=${encodeURIComponent(item.id)}`}
                        className="font-medium text-text-primary hover:text-accent-600 hover:underline"
                      >
                        {item.title}
                      </Link>
                      <div className="text-caption-1-regular text-text-tertiary">
                        {item.referenceNumber} · {item.blockName} · {SECTOR_META[item.sector].label}
                      </div>
                    </SimpleCell>
                    <SimpleCell>
                      <ToneChip tone={item.status === 'RECOMMENDED' ? 'warning' : 'neutral'} label={item.stageLabel} />
                    </SimpleCell>
                    <SimpleCell align="end">
                      <span className="font-mono tabular-nums">{formatINRCompact(item.estimatedBudget)}</span>
                    </SimpleCell>
                    <SimpleCell align="end">
                      <ToneChip tone={item.daysPending > 14 ? 'danger' : 'neutral'} label={`${item.daysPending}d`} />
                    </SimpleCell>
                    <SimpleCell align="end">
                      <Link
                        href={
                          item.status === 'RECOMMENDED'
                            ? `/dc/monitoring?tab=pre-sanction&select=${encodeURIComponent(item.id)}`
                            : `/admin/projects/${item.id}`
                        }
                        className="text-caption-1-medium whitespace-nowrap text-accent-600 hover:underline"
                      >
                        {item.status === 'RECOMMENDED' ? 'Decide' : 'View'}
                      </Link>
                    </SimpleCell>
                  </SimpleRow>
                ))}
              </SimpleTable>
            )}
          </SurfaceCard>
        </div>

        <div className="lg:col-span-5">
          <SurfaceCard
            title="Block-Wise Execution Snapshot"
            subtitle="Sanctioned works across Ramgarh’s six blocks."
            action={
              <ButtonLink href="/dc/register" size="small" variant="secondary" leadingIcon={RiCheckboxCircleLine}>
                Master register
              </ButtonLink>
            }
          >
            {data.blockHealth.length === 0 ? (
              <EmptyStateCard title="No sanctioned block works yet" description="Sanctioned or legacy projects will summarize by block here." />
            ) : (
              <SimpleTable ariaLabel="Block CSR summary" headers={['Block', 'Works', 'Status Mix', 'Outlay']}>
                {data.blockHealth.map((blk) => (
                  <SimpleRow key={blk.block}>
                    <SimpleCell>
                      <Link href={`/dc/register?block=${encodeURIComponent(blk.block)}`} className="font-medium text-text-primary hover:text-accent-600 hover:underline">
                        {blk.block}
                      </Link>
                    </SimpleCell>
                    <SimpleCell align="end">
                      <span className="font-mono tabular-nums">{blk.total}</span>
                    </SimpleCell>
                    <SimpleCell>
                      <div className="flex flex-wrap gap-1">
                        {blk.inProgress > 0 ? <ToneChip tone="info" label={`${blk.inProgress} active`} /> : null}
                        {blk.delayed > 0 ? <ToneChip tone="danger" label={`${blk.delayed} delayed`} /> : null}
                        {blk.completed > 0 ? <ToneChip tone="success" label={`${blk.completed} done`} /> : null}
                        {blk.inProgress === 0 && blk.delayed === 0 && blk.completed === 0 ? (
                          <ToneChip tone="neutral" label="Sanctioned" />
                        ) : null}
                      </div>
                    </SimpleCell>
                    <SimpleCell align="end">
                      <span className="font-mono tabular-nums">{formatINRCompact(blk.approvedBudget)}</span>
                    </SimpleCell>
                  </SimpleRow>
                ))}
              </SimpleTable>
            )}
          </SurfaceCard>
        </div>
      </div>

      {/* Industry §135 Snapshot */}
      <SurfaceCard
        title="Industries & Statutory CSR Overview (Companies Act §135)"
        subtitle="Net-profit 2% statutory obligations compared with recorded district CSR commitments."
        action={
          <ButtonLink href="/dc/register?tab=industries" size="small" variant="secondary" leadingIcon={RiBuilding2Line}>
            Open industry register
          </ButtonLink>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <KpiTile label="Registered Industries" value={formatNumber(data.industryOverview.length)} definition="Corporate CSR entities on portal" tone="muted" />
          <KpiTile label="Financials Verified" value={`${verifiedIndustries} / ${data.industryOverview.length}`} definition="District-checked §135 records" tone="muted" />
          <KpiTile label="Computed 2% Obligation" value={formatINRCompact(totalObligation)} definition="Based on 3-yr average net profit" tone="muted" />
          <KpiTile label="District CSR Commitments" value={formatINRCompact(totalDistrictCommits)} definition="MoUs + direct district deposits" tone="muted" />
        </div>
      </SurfaceCard>
    </div>
  );
}
