import type {Metadata} from 'next';
import {DcSubNav} from '@/components/dc/dc-sub-nav';
import {LegacyWorkspace} from '@/components/dc/legacy-workspace';
import {PageHeader} from '@/components/ui/common';
import {requirePageActor} from '@/server/authz';
import {getDcExecutiveData} from '@/server/services/dc-dashboard';

export const metadata: Metadata = {title: 'Past Years CSR Data & Documents'};

export default async function DcLegacyPage() {
  await requirePageActor({workspace: 'dc', permission: 'legacy.manage', next: '/dc/legacy'});
  const data = await getDcExecutiveData();

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
      <PageHeader
        title="Past 2–3 Years CSR Data & Documents"
        description="Onboard prior-year CSR projects, sanction letters, utilization certificates, and historical district records."
      />
      <DcSubNav />
      <LegacyWorkspace data={data} />
    </div>
  );
}
