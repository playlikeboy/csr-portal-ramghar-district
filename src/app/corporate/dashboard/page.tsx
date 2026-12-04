import type {Metadata} from 'next';
import {requirePageActor} from '@/server/authz';
import {CorporateDashboard} from '@/components/partner-workspace/dashboards';

export const metadata: Metadata = {title: 'Dashboard'};

export default async function Page() {
  const actor = await requirePageActor({workspace: 'corporate', next: '/corporate/dashboard'});
  return <CorporateDashboard actor={actor} />;
}
