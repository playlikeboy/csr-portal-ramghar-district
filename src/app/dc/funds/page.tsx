import type {Metadata} from 'next';
import {FundWorkspace} from '@/components/dc/fund-workspace';
import {PageHeader} from '@/components/ui/common';
import {requirePageActor} from '@/server/authz';
import {can} from '@/server/rbac';
import {getFundDashboard} from '@/server/services/funds';

export const metadata: Metadata = {title: 'Funds & Sanctions Ledger'};

export default async function DcFundsPage({searchParams}: {searchParams: Promise<Record<string, string | undefined>>}) {
  const actor = await requirePageActor({workspace: 'dc', permission: 'fund.view', next: '/dc/funds'});
  const sp = await searchParams;
  const data = await getFundDashboard(sp.account);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 p-4 sm:p-6">
      <PageHeader
        title="District CSR Funds &amp; Sanctions"
        description="Track total fund remaining, record direct company deposits, sync monthly bank interest, and manage project sanctions."
      />
      <FundWorkspace data={data} canManage={can(actor.role, 'fund.manage')} />
    </div>
  );
}
