import type {Metadata} from 'next';
import {PartnerPortalsManager} from '@/components/admin/partner-portals-manager';
import {ButtonLink} from '@/components/base/buttons/button';
import {PageHeader} from '@/components/ui/common';
import {requirePageActor} from '@/server/authz';
import {getAdminPartnerPortals} from '@/server/services/home-showcase';

export const metadata: Metadata = {title: 'Partner portals'};

export default async function AdminPartnerPortalsPage() {
  await requirePageActor({workspace: 'admin', permission: 'content.manage', next: '/admin/partner-portals'});
  const items = await getAdminPartnerPortals();

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5 p-3 sm:p-4 lg:p-0">
      <PageHeader
        title="CSR Partners, PSUs & Institutional Portals"
        description="Add, edit, hide, reorder or remove the logos shown on the landing page and partners page."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Partner portals'}]}
        actions={
          <ButtonLink href="/" target="_blank" size="small" variant="secondary">
            View landing page
          </ButtonLink>
        }
      />
      <PartnerPortalsManager items={items} />
    </div>
  );
}
