import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {VStack} from '@astryxdesign/core/Stack';
import {requirePageActor} from '@/server/authz';
import {listBlocks} from '@/server/services/department';
import {PageHeader} from '@/components/ui/common';
import {ProposalWizard, EMPTY_WIZARD} from '@/components/department/proposal-wizard';

export const metadata = {title: 'New project proposal'};

export default async function NewProposalPage() {
  await requirePageActor({workspace: 'department', permission: 'project.create'});
  const blocks = await listBlocks();
  return (
    <Layout
      height="auto"
      contentWidth={1040}
      content={
        <LayoutContent padding={6}>
          <VStack gap={5}>
            <PageHeader
              title="New project proposal"
              description="Work through the steps at your own pace — save a draft anytime. Your department is set automatically from your account."
              breadcrumbs={[{label: 'Department', href: '/department/dashboard'}, {label: 'Projects', href: '/department/projects'}, {label: 'New proposal'}]}
            />
            <ProposalWizard initial={EMPTY_WIZARD} blocks={blocks} />
          </VStack>
        </LayoutContent>
      }
    />
  );
}
