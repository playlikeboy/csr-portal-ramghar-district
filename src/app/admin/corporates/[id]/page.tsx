import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {requirePageActor} from '@/server/authz';
import {OrgDetail} from '@/components/partners/org-detail';

export const metadata: Metadata = {title: 'Corporate partner'};

export default async function CorporateDetailPage({params}: {params: Promise<{id: string}>}) {
  const actor = await requirePageActor({workspace: 'admin', permission: 'org.view_all'});
  const {id} = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  return <OrgDetail actor={actor} id={id} kind="CORPORATE" />;
}
