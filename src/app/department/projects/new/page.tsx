import {PageHeader} from '@/components/ui/common';
import {EMPTY_WIZARD, ProposalWizard} from '@/components/department/proposal-wizard';
import {requirePageActor} from '@/server/authz';
import {listBlocks} from '@/server/services/department';

export const metadata = {title: 'New project proposal'};

export default async function NewProposalPage() {
  await requirePageActor({workspace: 'department', permission: 'project.create'});
  const blocks = await listBlocks();
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader
        title="New project proposal"
        description="Work through the steps at your own pace — save a draft anytime. Your department is set automatically from your account."
        breadcrumbs={[
          {label: 'Department', href: '/department/dashboard'},
          {label: 'Projects', href: '/department/projects'},
          {label: 'New proposal'},
        ]}
      />
      <ProposalWizard initial={EMPTY_WIZARD} blocks={blocks} />
    </div>
  );
}
