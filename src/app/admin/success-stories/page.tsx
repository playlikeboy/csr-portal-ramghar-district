import type {Metadata} from 'next';
import {SuccessStoriesManager} from '@/components/admin/success-stories-manager';
import {ButtonLink} from '@/components/base/buttons/button';
import {PageHeader} from '@/components/ui/common';
import {requirePageActor} from '@/server/authz';
import {getAdminSuccessStories, getHomeSuccessStoriesEnabled} from '@/server/services/portal-content';

export const metadata: Metadata = {title: 'Success stories manager'};

export default async function AdminSuccessStoriesPage() {
  await requirePageActor({workspace: 'admin', permission: 'content.manage', next: '/admin/success-stories'});
  const [items, homeSectionEnabled] = await Promise.all([
    getAdminSuccessStories(),
    getHomeSuccessStoriesEnabled(),
  ]);

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5 p-3 sm:p-4 lg:p-0">
      <PageHeader
        title="Success stories"
        description="Find a story, edit it, or add a new one. The list stays in view until you open the editor."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Success stories'}]}
        actions={
          <ButtonLink href="/success-stories" target="_blank" size="small" variant="secondary">
            View public page
          </ButtonLink>
        }
      />
      <SuccessStoriesManager items={items} homeSectionEnabled={homeSectionEnabled} />
    </div>
  );
}
