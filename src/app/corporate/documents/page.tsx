import type {Metadata} from 'next';
import {requirePageActor} from '@/server/authz';
import {OrgDocumentsView} from '@/components/partner-workspace/views';

export const metadata: Metadata = {title: 'Documents'};

export default async function Page() {
  const actor = await requirePageActor({workspace: 'corporate', permission: 'document.upload', next: '/corporate/documents'});
  return <OrgDocumentsView actor={actor} />;
}
