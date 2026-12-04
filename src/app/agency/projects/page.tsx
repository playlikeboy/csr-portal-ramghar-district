import type {Metadata} from 'next';
import {requirePageActor} from '@/server/authz';
import {MonitoringView} from '@/components/partner-workspace/views';

export const metadata: Metadata = {title: 'Assigned projects'};

export default async function Page() {
  const actor = await requirePageActor({workspace: 'agency', permission: 'partnership.view_own', next: '/agency/projects'});
  return (
    <MonitoringView
      actor={actor}
      projectBase="/agency/projects"
      title="Assigned projects"
      description="Projects where your organization is a recorded implementing partner: milestones, your submitted reports and their review status."
    />
  );
}
