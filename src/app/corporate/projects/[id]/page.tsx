import type {Metadata} from 'next';
import {requirePageActor} from '@/server/authz';
import {PartnerProjectView} from '@/components/partner-workspace/project-view';

export const metadata: Metadata = {title: 'Project'};

export default async function Page({params}: {params: Promise<{id: string}>}) {
  const {id} = await params;
  const actor = await requirePageActor({workspace: 'corporate', permission: 'project.view_public', next: `/corporate/projects/${id}`});
  return <PartnerProjectView actor={actor} projectId={id} basePath="/corporate/projects" listLabel="Discover projects" />;
}
