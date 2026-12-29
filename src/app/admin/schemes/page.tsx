import type {Metadata} from 'next';
import {SchemesManager} from '@/components/admin/schemes-manager';
import {ButtonLink} from '@/components/base/buttons/button';
import {PageHeader} from '@/components/ui/common';
import {requirePageActor} from '@/server/authz';
import {getAllSchemes} from '@/server/services/gov-schemes';

export const metadata: Metadata = {title: 'Government schemes'};

export default async function AdminSchemesPage() {
  await requirePageActor({workspace: 'admin', permission: 'content.manage', next: '/admin/schemes'});
  const schemes = await getAllSchemes();

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5 p-3 sm:p-4 lg:p-0">
      <PageHeader
        title="Government schemes"
        description="Add, edit, hide or delete the schemes on the public Schemes page."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Government schemes'}]}
        actions={
          <ButtonLink href="/schemes" target="_blank" size="small" variant="secondary">
            View public page
          </ButtonLink>
        }
      />
      <SchemesManager schemes={schemes} />
    </div>
  );
}
