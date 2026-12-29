import type {Metadata} from 'next';
import {requirePageActor} from '@/server/authz';
import {DiscoveryView} from '@/components/partner-workspace/discovery-view';

export const metadata: Metadata = {title: 'Find projects'};
type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function Page({searchParams}: {searchParams: SP}) {
  const actor = await requirePageActor({workspace: 'corporate', permission: 'project.view_public', next: '/corporate/projects'});
  return (
    <DiscoveryView
      actor={actor}
      searchParams={await searchParams}
      basePath="/corporate/projects"
      title="Find projects"
      description="Approved projects that need a CSR partner, best match first."
    />
  );
}
