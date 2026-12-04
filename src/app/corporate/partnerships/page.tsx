import type {Metadata} from 'next';
import {requirePageActor} from '@/server/authz';
import {PartnershipsView} from '@/components/partner-workspace/views';

export const metadata: Metadata = {title: 'Partnerships'};

export default async function Page() {
  const actor = await requirePageActor({workspace: 'corporate', permission: 'partnership.view_own', next: '/corporate/partnerships'});
  return <PartnershipsView actor={actor} projectBase="/corporate/projects" />;
}
