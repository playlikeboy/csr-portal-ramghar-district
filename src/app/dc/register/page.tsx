import type {Metadata} from 'next';
import {DcSubNav} from '@/components/dc/dc-sub-nav';
import {RegisterWorkspace} from '@/components/dc/register-workspace';
import {PageHeader} from '@/components/ui/common';
import {requirePageActor} from '@/server/authz';
import {can} from '@/server/rbac';
import {getDcExecutiveData} from '@/server/services/dc-dashboard';

export const metadata: Metadata = {title: 'Master Register'};

export default async function DcRegisterPage() {
  const actor = await requirePageActor({workspace: 'dc', permission: 'project.view_internal', next: '/dc/register'});
  const data = await getDcExecutiveData();

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
      <PageHeader
        title="Master Register"
        description="All sanctioned works, and what each company must spend on CSR."
      />
      <DcSubNav />
      <RegisterWorkspace
        data={data}
        canEditIndustries={can(actor.role, 'org.verify') || can(actor.role, 'fund.manage')}
      />
    </div>
  );
}
