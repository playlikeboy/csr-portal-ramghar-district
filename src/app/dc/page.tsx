import type {Metadata} from 'next';
import Link from 'next/link';
import {
  RiAddCircleLine,
  RiBankLine,
  RiCheckboxCircleLine,
  RiFileHistoryLine,
  RiFundsLine,
  RiPercentLine,
  RiShieldCheckLine,
} from '@remixicon/react';
import {ButtonLink} from '@/components/base/buttons/button';
import {AlertBanner, EmptyStateCard, PageHeader, SurfaceCard, ToneChip} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {SECTOR_META, formatINRCompact} from '@/lib/format';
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
  emphasis = 'default',
}: {
  label: string;
  value: string;
  hint: string;
  href: string;
  emphasis?: 'default' | 'accent' | 'warning';
}) {
  return (
    <Link
      href={href}
      className={cx(
        'flex flex-col gap-1.5 rounded-3xl border p-4 shadow-2xs transition-colors hover:bg-background-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
        emphasis === 'accent'
          ? 'border-accent-500/50 bg-background-primary-default'
          : emphasis === 'warning'
            ? 'border-border-button-default bg-status-orange-background/25'
            : 'border-border-button-default bg-background-primary-default',
      )}
    >
      <span className="text-body-2-medium text-text-secondary">{label}</span>
      <span className="text-title-1-semibold text-text-primary tabular-nums">{value}</span>
      <span className="text-caption-1-regular text-text-tertiary">{hint}</span>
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
  const mfaNotice = !actor.mfaEnabled;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 p-4 sm:p-6">
      <PageHeader
        title="DC Executive CSR Overview"
        description="Bird’s-eye district position across bank receipts, remaining sanctions balance, and scheme execution."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canManageFunds ? (
              <>
                <ButtonLink href="/dc/funds#direct-deposit" size="small" variant="primary" leadingIcon={RiAddCircleLine}>
                  Add company fund
                </ButtonLink>
                <ButtonLink href="/dc/funds#bank-interest" size="small" variant="secondary" leadingIcon={RiPercentLine}>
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

      {mfaNotice ? (
        <AlertBanner
          tone="warning"
          title="Authority MFA is recommended on your account"
          description={
            isDemoMode()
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

      {/* Top 4 Fund & Commitment KPIs — cash receipts kept distinct from MoU commitments */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-headline-medium text-text-primary">District Fund Availability</h2>
          <span className="text-caption-1-regular text-text-tertiary">
            Receipts &amp; bank interest tracked separately from project MoU commitments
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
            hint={pos ? `Bank balance ${formatINRCompact(pos.bankBalance)} − unreleased sanctions ${formatINRCompact(pos.reserved)}` : 'Initialise ledger in Funds & Sanctions'}
            href="/dc/funds"
            emphasis="accent"
          />
          <BirdEyeTile
            label="Cumulative Funds Received"
            value={pos ? formatINRCompact(pos.cumulativeReceived) : '₹0'}
            hint={pos ? `Direct deposits ${formatINRCompact(pos.companyReceipts)} + Opening/Legacy ${formatINRCompact(pos.openingBalance + pos.legacyReceipts)}` : 'No bank ledger deposits posted yet'}
            href="/dc/funds#ledger-entries"
          />
          <BirdEyeTile
            label="Bank Interest Added"
            value={pos ? formatINRCompact(pos.interestCredits) : '₹0'}
            hint="Monthly interest synced directly into available district funds"
            href="/dc/funds#bank-interest"
          />
          <BirdEyeTile
            label="Administrative Sanctions"
            value={formatINRCompact(pos ? pos.totalAllocated : p.totalApprovedSanctions)}
            hint={`Portfolio sanctions ${formatINRCompact(p.totalApprovedSanctions)} · Exp verified ${formatINRCompact(p.totalExpenditureVerified)}`}
            href="/dc/register"
            emphasis={b.pendingSanctions > 0 ? 'warning' : 'default'}
          />
        </div>
      </section>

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
            title="Proposals Awaiting DC Action &amp; Pre-Sanction"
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
              <SimpleTable ariaLabel="Pre-sanction pendency" headers={['Proposal', 'Stage', 'Budget', 'Pending']}>
                {data.preSanctionPipeline.slice(0, 6).map((item) => (
                  <SimpleRow key={item.id}>
                    <SimpleCell>
                      <Link href={`/dc/monitoring?tab=pre-sanction`} className="font-medium text-text-primary hover:text-accent-600 hover:underline">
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
                      <span className="tabular-nums">{formatINRCompact(item.estimatedBudget)}</span>
                    </SimpleCell>
                    <SimpleCell align="end">
                      <span className="tabular-nums text-text-secondary">{item.daysPending}d</span>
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
            subtitle="Sanctioned works and expenditure across Ramgarh's six blocks."
            action={
              <ButtonLink href="/dc/register" size="small" variant="secondary" leadingIcon={RiCheckboxCircleLine}>
                Master register
              </ButtonLink>
            }
          >
            {data.blockHealth.length === 0 ? (
              <EmptyStateCard title="No sanctioned block works yet" description="Sanctioned or legacy projects will summarize by block here." />
            ) : (
              <SimpleTable ariaLabel="Block CSR summary" headers={['Block', 'Works', 'Active / Delayed', 'Outlay']}>
                {data.blockHealth.map((blk) => (
                  <SimpleRow key={blk.block}>
                    <SimpleCell>
                      <Link href={`/dc/register?block=${encodeURIComponent(blk.block)}`} className="font-medium text-text-primary hover:text-accent-600 hover:underline">
                        {blk.block}
                      </Link>
                    </SimpleCell>
                    <SimpleCell align="end">
                      <span className="tabular-nums">{blk.total}</span>
                    </SimpleCell>
                    <SimpleCell>
                      <div className="flex flex-wrap gap-1">
                        <ToneChip tone="info" label={`${blk.inProgress} active`} />
                        {blk.delayed > 0 ? <ToneChip tone="danger" label={`${blk.delayed} delayed`} /> : null}
                      </div>
                    </SimpleCell>
                    <SimpleCell align="end">
                      <span className="tabular-nums">{formatINRCompact(blk.approvedBudget)}</span>
                    </SimpleCell>
                  </SimpleRow>
                ))}
              </SimpleTable>
            )}
          </SurfaceCard>
        </div>
      </div>
    </div>
  );
}
