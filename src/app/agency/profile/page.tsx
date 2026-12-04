import type {Metadata} from 'next';
import {requirePageActor} from '@/server/authz';
import {VStack} from '@astryxdesign/core/Stack';
import {OrgProfileView, OrgSettingsView} from '@/components/partner-workspace/views';

export const metadata: Metadata = {title: 'Organization profile'};

export default async function Page() {
  const actor = await requirePageActor({workspace: 'agency', permission: 'org.manage_own', next: '/agency/profile'});
  return (
    <VStack gap={0}>
      <OrgProfileView actor={actor} />
      <OrgSettingsView actor={actor} title="Members and password" />
    </VStack>
  );
}
