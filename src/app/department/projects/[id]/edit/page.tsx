import {notFound} from 'next/navigation';
import {ButtonLink} from '@/components/base/buttons/button';
import {FrozenBanner} from '@/components/admin/frozen';
import {ProposalWizard} from '@/components/department/proposal-wizard';
import {AlertBanner, PageHeader, ProjectStatusBadge} from '@/components/ui/common';
import {toWizardValues} from '@/lib/wizard-values';
import {requirePageActor} from '@/server/authz';
import {getDeptProjectDetail, getEditableProject, listActiveDepartments, listBlocks} from '@/server/services/department';
import {getFreeze} from '@/server/services/freeze';

export const metadata = {title: 'Edit proposal'};

export default async function EditProposalPage({params}: {params: Promise<{id: string}>}) {
  const {id} = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const actor = await requirePageActor({workspace: 'department', permission: 'project.edit_own_department'});
  const p = await getEditableProject(actor, id);
  if (!p) notFound();
  const editable = p.status === 'DRAFT' || p.status === 'CHANGES_REQUESTED';
  const needsDepartmentPicker = !actor.departmentId;
  const [freeze, blocks, detail, departments] = await Promise.all([
    getFreeze('project', p.id),
    listBlocks(),
    p.status === 'CHANGES_REQUESTED' ? getDeptProjectDetail(actor, id) : Promise.resolve(null),
    needsDepartmentPicker ? listActiveDepartments() : Promise.resolve(undefined),
  ]);
  return (
    <div className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader
        title={`Edit · ${p.title}`}
        eyebrow={<ProjectStatusBadge status={p.status} />}
        breadcrumbs={[
          {label: 'Department', href: '/department/dashboard'},
          {label: 'Projects', href: '/department/projects'},
          {label: p.referenceNumber, href: `/department/projects/${p.id}`},
          {label: 'Edit'},
        ]}
        actions={
          <ButtonLink href={`/department/projects/${p.id}`} variant="secondary">
            View project
          </ButtonLink>
        }
      />
      {detail?.latestReturn ? (
        <AlertBanner
          tone="warning"
          title="Returned for changes"
          description={detail.latestReturn.comments ?? 'See the review thread on the project page.'}
        />
      ) : null}
      {freeze ? (
        <FrozenBanner info={freeze} />
      ) : editable ? (
        <ProposalWizard projectId={p.id} initial={toWizardValues(p)} blocks={blocks} departments={departments} status={p.status} referenceNumber={p.referenceNumber} />
      ) : (
        <AlertBanner
          tone="info"
          title="This proposal is locked"
          description="Only drafts and proposals returned for changes can be edited. Ask the reviewer to return it if a correction is needed."
        />
      )}
    </div>
  );
}
