import type {Metadata} from 'next';
import Link from 'next/link';
import {
  RiAddCircleLine,
  RiBankLine,
  RiFileHistoryLine,
  RiFundsLine,
  RiPercentLine,
} from '@remixicon/react';
import {ExecutiveCsrWorkbench} from '@/components/analytics/executive-csr-workbench';
import {ButtonLink} from '@/components/base/buttons/button';
import {DcSubNav} from '@/components/dc/dc-sub-nav';
import {AlertBanner, EmptyStateCard, PageHeader, SurfaceCard, ToneChip} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {SECTOR_META, formatINRCompact} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {can} from '@/server/rbac';
import {getDcExecutiveData} from '@/server/services/dc-dashboard';

export const metadata: Metadata = {title: 'DC Executive Dashboard'};

export default async function DcOverviewPage() {
  const actor = await requirePageActor({workspace: 'dc', permission: 'fund.view', next: '/dc'});
  const data = await getDcExecutiveData();
  const canManageFunds = can(actor.role, 'fund.manage');
  const pendingDecisions = data.preSanctionPipeline.filter((p) => p.status === 'RECOMMENDED');

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader
        dataTour="dash-header"
        title="DC Executive CSR Dashboard"
        description="District fund position, CSR company contributions, sanctions & block analytics."
        actions={
          <div className="flex max-w-full flex-wrap items-center gap-2">
            {canManageFunds ? (
              <>
                <ButtonLink href="/dc/funds?tab=receipts#direct-deposit" size="small" variant="primary" leadingIcon={RiAddCircleLine}>
                  Add Deposit
                </ButtonLink>
                <ButtonLink href="/dc/funds?tab=receipts#bank-interest" size="small" variant="secondary" leadingIcon={RiPercentLine}>
                  Bank Interest
                </ButtonLink>
                <ButtonLink href="/dc/legacy" size="small" variant="secondary" leadingIcon={RiFileHistoryLine}>
                  Past Years
                </ButtonLink>
              </>
            ) : (
              <ButtonLink href="/dc/funds" size="small" variant="secondary" leadingIcon={RiFundsLine}>
                Fund Ledger
              </ButtonLink>
            )}
          </div>
        }
      />

      <DcSubNav />

      {!data.fundDashboard.position && canManageFunds ? (
        <AlertBanner
          tone="info"
          title="District CSR Bank Ledger not initialised"
          description="Set opening balance to track direct deposits and remaining funds."
          action={
            <ButtonLink href="/dc/funds" size="small" variant="primary" leadingIcon={RiBankLine}>
              Initialise Ledger
            </ButtonLink>
          }
        />
      ) : null}

      {data.fundDashboard.pendingPartnerSubmissionsCount > 0 && canManageFunds ? (
        <AlertBanner
          tone="warning"
          title={`${data.fundDashboard.pendingPartnerSubmissionsCount} CSR partner fund remittance(s) awaiting verification`}
          description="Review CSR partner bank transfer proofs and approve them to credit into the District CSR Bank Ledger."
          action={
            <ButtonLink href="/dc/funds?tab=submissions" size="small" variant="primary" leadingIcon={RiFundsLine}>
              Review Partner Funds
            </ButtonLink>
          }
        />
      ) : null}

      <div data-tour="dash-workbench" className="min-w-0">
        <ExecutiveCsrWorkbench data={data} />
      </div>

      {/* Concise DC Sanction Queue */}
      <SurfaceCard
        dataTour="dash-queue"
        title={`Proposals Awaiting DC Decision (${pendingDecisions.length})`}
        action={
          <ButtonLink href="/dc/monitoring?tab=pre-sanction" size="small" variant="secondary">
            All Pipeline ({data.preSanctionPipeline.length})
          </ButtonLink>
        }
      >
        {data.preSanctionPipeline.length === 0 ? (
          <EmptyStateCard title="No pending pre-sanction proposals" />
        ) : (
          <div className="min-w-0 overflow-x-auto">
            <SimpleTable ariaLabel="Pre-sanction proposals" headers={['Proposal', 'Block / Dept', 'Stage', 'Est. Cost', 'Action']}>
              {data.preSanctionPipeline.slice(0, 6).map((item) => (
                <SimpleRow key={item.id}>
                  <SimpleCell>
                    <Link
                      href={`/dc/monitoring?tab=pre-sanction&select=${encodeURIComponent(item.id)}`}
                      className="font-medium text-text-primary hover:text-portal-active hover:underline"
                    >
                      {item.title}
                    </Link>
                    <div className="text-caption-1-regular text-text-tertiary">
                      {item.referenceNumber} · {SECTOR_META[item.sector]?.label ?? item.sector}
                    </div>
                  </SimpleCell>
                  <SimpleCell>
                    <span className="text-body-2-regular text-text-secondary">
                      {item.blockName} · {item.departmentName}
                    </span>
                  </SimpleCell>
                  <SimpleCell>
                    <ToneChip tone={item.status === 'RECOMMENDED' ? 'warning' : 'neutral'} label={item.stageLabel} />
                  </SimpleCell>
                  <SimpleCell align="end" className="font-mono tabular-nums">
                    {formatINRCompact(item.estimatedBudget)}
                  </SimpleCell>
                  <SimpleCell align="end">
                    <Link
                      href={`/dc/monitoring?tab=pre-sanction&select=${encodeURIComponent(item.id)}`}
                      className="text-caption-1-semibold text-portal-active hover:underline"
                    >
                      {item.status === 'RECOMMENDED' ? 'Decide →' : 'Open →'}
                    </Link>
                  </SimpleCell>
                </SimpleRow>
              ))}
            </SimpleTable>
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}
