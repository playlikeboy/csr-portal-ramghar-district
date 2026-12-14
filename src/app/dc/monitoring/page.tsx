import type {Metadata} from 'next';
import {MonitoringWorkspace} from '@/components/dc/monitoring-workspace';
import {PageHeader} from '@/components/ui/common';
import {requirePageActor} from '@/server/authz';
import {can} from '@/server/rbac';
import {getDcExecutiveData} from '@/server/services/dc-dashboard';

export const metadata: Metadata = {title: 'Pre & Post-Sanction Monitoring'};

export default async function DcMonitoringPage({searchParams}: {searchParams: Promise<Record<string, string | undefined>>}) {
  const actor = await requirePageActor({workspace: 'dc', permission: 'project.view_internal', next: '/dc/monitoring'});
  const sp = await searchParams;
  const data = await getDcExecutiveData();
  const initialTab = sp.tab === 'pre-sanction' ? 'pre-sanction' : 'post-sanction';

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 p-4 sm:p-6">
      <PageHeader
        title="Pre &amp; Post-Sanction Monitoring"
        description="Unified physical and financial monitoring for sanctioned works alongside pre-sanction proposal pendency."
      />
      <MonitoringWorkspace data={data} initialTab={initialTab} canSanction={can(actor.role, 'project.decide')} />
    </div>
  );
}
