import type {Metadata} from 'next';
import {requirePageActor} from '@/server/authz';
import {MonitoringView} from '@/components/partner-workspace/views';

export const metadata: Metadata = {title: 'Projects'};

export default async function Page() {
  const actor = await requirePageActor({workspace: 'agency', permission: 'partnership.view_own', next: '/agency/projects'});
  return (
    <MonitoringView
      actor={actor}
      projectBase="/agency/projects"
      title="Projects"
      description="Money, milestones and progress of your projects."
    />
  );
}
