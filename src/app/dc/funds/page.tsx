import type {Metadata} from 'next';
import {DcSubNav} from '@/components/dc/dc-sub-nav';
import {FundWorkspace} from '@/components/dc/fund-workspace';
import {PageHeader} from '@/components/ui/common';
import {requirePageActor} from '@/server/authz';
import {can} from '@/server/rbac';
import {getFundDashboard} from '@/server/services/funds';

export const metadata: Metadata = {title: 'Funds'};

export default async function DcFundsPage({searchParams}: {searchParams: Promise<Record<string, string | undefined>>}) {
  const actor = await requirePageActor({workspace: 'dc', permission: 'fund.view', next: '/dc/funds'});
  const sp = await searchParams;
  const data = await getFundDashboard(sp.account);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
      <PageHeader
        title="Funds"
        description="What came in, what was released and what is left."
      />
      <DcSubNav />
      <FundWorkspace data={data} canManage={can(actor.role, 'fund.manage')} />
    </div>
  );
}
