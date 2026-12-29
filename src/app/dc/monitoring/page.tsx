import type {Metadata} from 'next';
import {DcSubNav} from '@/components/dc/dc-sub-nav';
import {MonitoringWorkspace} from '@/components/dc/monitoring-workspace';
import {PageHeader} from '@/components/ui/common';
import {requirePageActor} from '@/server/authz';
import {can} from '@/server/rbac';
import {getDcExecutiveData} from '@/server/services/dc-dashboard';

export const metadata: Metadata = {title: 'Monitoring'};

export default async function DcMonitoringPage({searchParams}: {searchParams: Promise<Record<string, string | undefined>>}) {
  const actor = await requirePageActor({workspace: 'dc', permission: 'project.view_internal', next: '/dc/monitoring'});
  const sp = await searchParams;
  const data = await getDcExecutiveData();

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
      <PageHeader
        title="Monitoring"
        description="Progress of sanctioned works, and proposals on the way."
      />
      <DcSubNav />
      <MonitoringWorkspace
        data={data}
        initialSelectedId={sp.select ?? null}
        canSanction={can(actor.role, 'project.decide')}
      />
    </div>
  );
}
