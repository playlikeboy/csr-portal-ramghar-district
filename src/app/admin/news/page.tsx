import type {Metadata} from 'next';
import {NewsManager} from '@/components/admin/news-manager';
import {PageHeader} from '@/components/ui/common';
import {requirePageActor} from '@/server/authz';
import {getAdminNews} from '@/server/services/portal-content';

export const metadata: Metadata = {title: 'News & updates manager'};

export default async function AdminNewsPage() {
  await requirePageActor({workspace: 'admin', permission: 'content.manage', next: '/admin/news'});
  const items = await getAdminNews();

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
      <PageHeader
        title="News & Updates Manager"
        description="Manage district CSR circulars, notices, and announcements displayed on the public portal."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'News & updates'}]}
      />
      <NewsManager items={items} />
    </div>
  );
}
