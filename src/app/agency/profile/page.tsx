import type {Metadata} from 'next';
import {OrgProfileView, OrgSettingsView} from '@/components/partner-workspace/views';
import {requirePageActor} from '@/server/authz';

export const metadata: Metadata = {title: 'Organization profile'};

export default async function Page() {
  const actor = await requirePageActor({workspace: 'agency', permission: 'org.manage_own', next: '/agency/profile'});
  return (
    <div className="flex flex-col">
      <OrgProfileView actor={actor} />
      <OrgSettingsView actor={actor} title="Members, email and password" />
    </div>
  );
}
