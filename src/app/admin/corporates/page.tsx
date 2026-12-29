import type {Metadata} from 'next';
import {requirePageActor} from '@/server/authz';
import {OrgRegistry} from '@/components/partners/org-registry';

export const metadata: Metadata = {title: 'Corporate partners'};

export default async function CorporatesPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const actor = await requirePageActor({workspace: 'admin', permission: 'org.view_all'});
  return <OrgRegistry actor={actor} kind="CORPORATE" sp={await searchParams} />;
}
