import type {Metadata} from 'next';
import {requirePageActor} from '@/server/authz';
import {OrgDocumentsView} from '@/components/partner-workspace/views';

export const metadata: Metadata = {title: 'Documents'};

export default async function Page() {
  const actor = await requirePageActor({workspace: 'agency', permission: 'document.upload', next: '/agency/documents'});
  return <OrgDocumentsView actor={actor} />;
}
