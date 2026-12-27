import type {Metadata} from 'next';
import {AwardsManager} from '@/components/admin/awards-manager';
import {ButtonLink} from '@/components/base/buttons/button';
import {PageHeader} from '@/components/ui/common';
import {requirePageActor} from '@/server/authz';
import {getAdminAwards} from '@/server/services/portal-content';

export const metadata: Metadata = {title: 'District CSR awards'};

export default async function AdminAwardsPage() {
  await requirePageActor({workspace: 'admin', permission: 'content.manage', next: '/admin/awards'});
  const items = await getAdminAwards();

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5 p-3 sm:p-4 lg:p-0">
      <PageHeader
        title="District CSR awards"
        description="Browse awards first, then add or edit a citation for the public awards page."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'District awards'}]}
        actions={
          <ButtonLink href="/awards" target="_blank" size="small" variant="secondary">
            View public page
          </ButtonLink>
        }
      />
      <AwardsManager items={items} />
    </div>
  );
}
