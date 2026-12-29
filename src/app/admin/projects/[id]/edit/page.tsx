import type {Metadata} from 'next';
import {notFound, redirect} from 'next/navigation';
import {FrozenBanner} from '@/components/admin/frozen';
import {ProposalWizard} from '@/components/department/proposal-wizard';
import {PageHeader, ProjectStatusBadge} from '@/components/ui/common';
import {toApprovalValues, toWizardValues} from '@/lib/wizard-values';
import {requirePageActor} from '@/server/authz';
import {listActiveDepartments, listBlocks} from '@/server/services/department';
import {getFreeze} from '@/server/services/freeze';
import {getProjectById} from '@/server/services/projects';

export const metadata: Metadata = {title: 'Edit project'};

export default async function AdminEditProjectPage({params}: {params: Promise<{id: string}>}) {
  const {id} = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  await requirePageActor({workspace: 'admin', permission: 'project.edit_any', next: `/admin/projects/${id}/edit`});
  const p = await getProjectById(id);
  if (!p) notFound();
  if (p.isHistorical) redirect(`/dc/projects?edit=${p.id}`);
  const [freeze, blocks, departments] = await Promise.all([getFreeze('project', p.id), listBlocks(), listActiveDepartments(p.departmentId)]);

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-5">
      <PageHeader
        title="Edit project"
        description={p.title}
        eyebrow={<ProjectStatusBadge status={p.status} />}
        breadcrumbs={[
          {label: 'Projects', href: '/dc/projects'},
          {label: p.referenceNumber, href: `/admin/projects/${p.id}`},
          {label: 'Edit'},
        ]}
      />
      {freeze ? (
        <FrozenBanner info={freeze} />
      ) : (
        <ProposalWizard
          projectId={p.id}
          initial={toWizardValues(p)}
          approval={toApprovalValues(p)}
          loadedAt={p.updatedAt.toISOString()}
          blocks={blocks}
          departments={departments}
          status={p.status}
          referenceNumber={p.referenceNumber}
          adminBase
        />
      )}
    </div>
  );
}
