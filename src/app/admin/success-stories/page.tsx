import type {Metadata} from 'next';
import {SuccessStoriesManager} from '@/components/admin/success-stories-manager';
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
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
      <PageHeader
        title="Success Stories Manager"
        description="Add, edit, upload multiple photos for Ramgarh CSR success stories, and toggle visibility on the public landing page."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Success stories'}]}
      />
      <SuccessStoriesManager items={items} homeSectionEnabled={homeSectionEnabled} />
    </div>
  );
}
