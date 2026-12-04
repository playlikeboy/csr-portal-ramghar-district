import type {Metadata} from 'next';
import {requirePageActor} from '@/server/authz';
import {OrgSettingsView} from '@/components/partner-workspace/views';

export const metadata: Metadata = {title: 'Settings'};

export default async function Page() {
  const actor = await requirePageActor({workspace: 'corporate', next: '/corporate/settings'});
  return <OrgSettingsView actor={actor} title="Settings" />;
}
