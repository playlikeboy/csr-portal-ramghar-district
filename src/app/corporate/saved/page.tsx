import type {Metadata} from 'next';
import {requirePageActor} from '@/server/authz';
import {DiscoveryView} from '@/components/partner-workspace/discovery-view';

export const metadata: Metadata = {title: 'Saved projects'};
type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function Page({searchParams}: {searchParams: SP}) {
  const actor = await requirePageActor({workspace: 'corporate', next: '/corporate/saved'});
  return (
    <DiscoveryView
      actor={actor}
      searchParams={await searchParams}
      basePath="/corporate/projects"
      title="Saved projects"
      description="Your shortlist for the CSR committee. Saved projects are private to you."
      forceSaved
    />
  );
}
