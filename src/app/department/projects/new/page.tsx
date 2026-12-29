import {PageHeader} from '@/components/ui/common';
import {EMPTY_WIZARD, ProposalWizard} from '@/components/department/proposal-wizard';
import {requirePageActor} from '@/server/authz';
import {listActiveDepartments, listBlocks} from '@/server/services/department';

export const metadata = {title: 'New project proposal'};

export default async function NewProposalPage() {
  const actor = await requirePageActor({workspace: 'department', permission: 'project.create'});
  const needsDepartmentPicker = !actor.departmentId;
  const [blocks, departments] = await Promise.all([listBlocks(), needsDepartmentPicker ? listActiveDepartments() : Promise.resolve(undefined)]);
  return (
    <div className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-5">
      <PageHeader
        title="New project proposal"
        description={
          needsDepartmentPicker
            ? 'Work through the steps at your own pace — save a draft anytime. Choose the department responsible for this proposal.'
            : 'Work through the steps at your own pace — save a draft anytime. Your department is set automatically from your account.'
        }
        breadcrumbs={[
          {label: 'Department', href: '/department/dashboard'},
          {label: 'Projects', href: '/department/projects'},
          {label: 'New proposal'},
        ]}
      />
      <ProposalWizard initial={EMPTY_WIZARD} blocks={blocks} departments={departments} />
    </div>
  );
}
