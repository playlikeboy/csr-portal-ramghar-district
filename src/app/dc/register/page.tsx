import type {Metadata} from 'next';
import {DcSubNav} from '@/components/dc/dc-sub-nav';
import {RegisterWorkspace} from '@/components/dc/register-workspace';
import {PageHeader} from '@/components/ui/common';
import {requirePageActor} from '@/server/authz';
import {can} from '@/server/rbac';
import {getDcExecutiveData, type MasterRegisterBucket} from '@/server/services/dc-dashboard';

export const metadata: Metadata = {title: 'Master Register & Industry Overview'};

const VALID_BUCKETS = new Set<MasterRegisterBucket>(['SANCTIONED_NOT_STARTED', 'IN_PROGRESS', 'DELAYED', 'COMPLETED']);

export default async function DcRegisterPage({searchParams}: {searchParams: Promise<Record<string, string | undefined>>}) {
  const actor = await requirePageActor({workspace: 'dc', permission: 'project.view_internal', next: '/dc/register'});
  const sp = await searchParams;
  const data = await getDcExecutiveData();
  const initialBucket = sp.bucket && VALID_BUCKETS.has(sp.bucket as MasterRegisterBucket) ? (sp.bucket as MasterRegisterBucket) : 'ALL';
  const initialTab = sp.tab === 'industries' ? 'industries' : 'register';

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
      <PageHeader
        title="Master Register & Industry Overview"
        description="Filterable register of sanctioned works and Companies Act Section 135 net-profit CSR obligation overview."
      />
      <DcSubNav />
      <RegisterWorkspace
        data={data}
        initialTab={initialTab}
        initialBucket={initialBucket}
        initialBlock={sp.block}
        canEditIndustries={can(actor.role, 'org.verify') || can(actor.role, 'fund.manage')}
      />
    </div>
  );
}
