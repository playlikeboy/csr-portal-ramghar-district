import type {Metadata} from 'next';
import {requirePageActor} from '@/server/authz';
import {OrgProfileView} from '@/components/partner-workspace/views';

export const metadata: Metadata = {title: 'Company profile'};

export default async function Page() {
  const actor = await requirePageActor({workspace: 'corporate', permission: 'org.manage_own', next: '/corporate/profile'});
  return <OrgProfileView actor={actor} />;
}
