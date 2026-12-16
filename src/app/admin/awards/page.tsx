import type {Metadata} from 'next';
import {AwardsManager} from '@/components/admin/awards-manager';
import {PageHeader} from '@/components/ui/common';
import {requirePageActor} from '@/server/authz';
import {getAdminAwards} from '@/server/services/portal-content';

export const metadata: Metadata = {title: 'District CSR awards'};

export default async function AdminAwardsPage() {
  await requirePageActor({workspace: 'admin', permission: 'content.manage', next: '/admin/awards'});
  const items = await getAdminAwards();

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
      <PageHeader
        title="District CSR Awards Manager"
        description="Manage annual Ramgarh District CSR Awards published on the public awards page."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'District awards'}]}
      />
      <AwardsManager items={items} />
    </div>
  );
}
