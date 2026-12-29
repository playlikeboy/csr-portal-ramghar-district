import type {Metadata} from 'next';
import Link from 'next/link';
import {RiAddCircleLine, RiAddLine, RiBankLine, RiFundsLine} from '@remixicon/react';
import {ApproveProject} from '@/components/admin/approve-project';
import {ExecutiveCsrWorkbench} from '@/components/analytics/executive-csr-workbench';
import {ButtonLink} from '@/components/base/buttons/button';
import {DcSubNav} from '@/components/dc/dc-sub-nav';
import {AlertBanner, PageHeader, SurfaceCard, ToneChip} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {SECTOR_META, formatINRCompact} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {can, projectPowers, type ProjectPowers} from '@/server/rbac';
import {getDcExecutiveData, type DcExecutiveData} from '@/server/services/dc-dashboard';

export const metadata: Metadata = {title: 'CSR Dashboard'};

const PROPOSALS_SHOWN = 6;

export default async function DcOverviewPage() {
  const actor = await requirePageActor({workspace: 'dc', permission: 'fund.view', next: '/dc'});
  const data = await getDcExecutiveData();
  const canManageFunds = can(actor.role, 'fund.manage');
  const pendingFunds = data.fundDashboard.pendingPartnerSubmissionsCount;

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader
        dataTour="dash-header"
        title="District CSR Dashboard"
        description="Funds, projects and progress across Ramgarh."
        actions={
          canManageFunds ? (
            <div className="flex max-w-full flex-wrap items-center gap-2">
              <ButtonLink href="/dc/projects?add=1" size="small" variant="primary" leadingIcon={RiAddLine}>
                Add project
              </ButtonLink>
              <ButtonLink href="/dc/funds?tab=receipts#direct-deposit" size="small" variant="secondary" leadingIcon={RiAddCircleLine}>
                Add deposit
              </ButtonLink>
            </div>
          ) : undefined
        }
      />

      <DcSubNav />

      {!data.fundDashboard.position && canManageFunds ? (
        <AlertBanner
          tone="info"
          title="Add the district CSR bank account"
          description="Deposits, releases and the remaining fund are counted from it."
          action={
            <ButtonLink href="/dc/funds" size="small" variant="primary" leadingIcon={RiBankLine}>
              Add account
            </ButtonLink>
          }
        />
      ) : null}

      {pendingFunds > 0 && canManageFunds ? (
        <AlertBanner
          tone="warning"
          title={`${pendingFunds} company ${pendingFunds === 1 ? 'deposit waits' : 'deposits wait'} for your approval`}
          action={
            <ButtonLink href="/dc/funds?tab=submissions" size="small" variant="primary" leadingIcon={RiFundsLine}>
              Review
            </ButtonLink>
          }
        />
      ) : null}

      <div data-tour="dash-workbench" className="min-w-0">
        <ExecutiveCsrWorkbench data={data} />
      </div>

      <Proposals proposals={data.preSanctionPipeline} powers={projectPowers(actor.role)} />
    </div>
  );
}

/** Projects not approved yet. Hidden when there are none. */
function Proposals({proposals, powers}: {proposals: DcExecutiveData['preSanctionPipeline']; powers?: ProjectPowers}) {
  if (proposals.length === 0) return null;
  return (
    <SurfaceCard
      dataTour="dash-queue"
      title={`Waiting for approval (${proposals.length})`}
      action={
        <ButtonLink href="/dc/monitoring?tab=pre-sanction" size="small" variant="ghost">
          View all
        </ButtonLink>
      }
    >
      <SimpleTable ariaLabel="Projects waiting for approval" headers={['Project', 'Block / Dept', 'Stage', 'Est. cost', ...(powers ? ['Action'] : [])]}>
        {proposals.slice(0, PROPOSALS_SHOWN).map((item) => (
          <SimpleRow key={item.id}>
            <SimpleCell>
              <Link href={`/admin/projects/${item.id}`} className="font-medium text-text-primary hover:text-portal-active hover:underline">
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
            {powers ? (
              <SimpleCell align="end">
                <ApproveProject id={item.id} name={item.title} status={item.status} isFrozen={item.isFrozen} powers={powers} />
              </SimpleCell>
            ) : null}
          </SimpleRow>
        ))}
      </SimpleTable>
    </SurfaceCard>
  );
}
