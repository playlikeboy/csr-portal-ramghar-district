import type {Metadata} from 'next';
import {NewsManager} from '@/components/admin/news-manager';
import {ButtonLink} from '@/components/base/buttons/button';
import {PageHeader} from '@/components/ui/common';
import {requirePageActor} from '@/server/authz';
import {getAdminNews} from '@/server/services/portal-content';

export const metadata: Metadata = {title: 'News & updates manager'};

export default async function AdminNewsPage() {
  await requirePageActor({workspace: 'admin', permission: 'content.manage', next: '/admin/news'});
  const items = await getAdminNews();

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5 p-3 sm:p-4 lg:p-0">
      <PageHeader
        title="News and updates"
        description="Search published notices, then add or edit an item when needed."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'News & updates'}]}
        actions={
          <ButtonLink href="/news" target="_blank" size="small" variant="secondary">
            View public page
          </ButtonLink>
        }
      />
      <NewsManager items={items} />
    </div>
  );
}
