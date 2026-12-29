import type {Metadata} from 'next';
import {requirePageActor} from '@/server/authz';
import {OrgRegistry} from '@/components/partners/org-registry';

export const metadata: Metadata = {title: 'Implementing agencies'};

export default async function AgenciesPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const actor = await requirePageActor({workspace: 'admin', permission: 'org.view_all'});
  return <OrgRegistry actor={actor} kind="IMPLEMENTING_AGENCY" sp={await searchParams} />;
}
