import type {Metadata} from 'next';
import {requirePageActor} from '@/server/authz';
import {AgencyDashboard} from '@/components/partner-workspace/dashboards';

export const metadata: Metadata = {title: 'Dashboard'};

export default async function Page() {
  const actor = await requirePageActor({workspace: 'agency', next: '/agency/dashboard'});
  return <AgencyDashboard actor={actor} />;
}
