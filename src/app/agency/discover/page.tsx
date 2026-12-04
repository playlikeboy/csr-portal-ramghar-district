import type {Metadata} from 'next';
import {requirePageActor} from '@/server/authz';
import {DiscoveryView} from '@/components/partner-workspace/discovery-view';

export const metadata: Metadata = {title: 'Discover projects'};
type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function Page({searchParams}: {searchParams: SP}) {
  const actor = await requirePageActor({workspace: 'agency', permission: 'project.view_public', next: '/agency/discover'});
  return (
    <DiscoveryView
      actor={actor}
      searchParams={await searchParams}
      basePath="/agency/discover"
      title="Discover projects"
      description="Listed projects where your organization could offer implementation support. Ranked by fit with your focus areas and blocks."
    />
  );
}
