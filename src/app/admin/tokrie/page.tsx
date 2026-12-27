import type {Metadata} from 'next';
import {TokrieShowcaseManager} from '@/components/admin/tokrie-showcase-manager';
import {ButtonLink} from '@/components/base/buttons/button';
import {PageHeader} from '@/components/ui/common';
import {requirePageActor} from '@/server/authz';
import {getAdminTokrieShowcase} from '@/server/services/home-showcase';

export const metadata: Metadata = {title: 'Ramgarh की Tokrie showcase'};

export default async function AdminTokriePage() {
  await requirePageActor({workspace: 'admin', permission: 'content.manage', next: '/admin/tokrie'});
  const content = await getAdminTokrieShowcase();

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5 p-3 sm:p-4 lg:p-0">
      <PageHeader
        title="Ramgarh की Tokrie landing section"
        description="Edit the District Marketplace heading, copy, links, categories and images shown on the public landing page."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Tokrie showcase'}]}
        actions={
          <ButtonLink href="/#tokrie-ramgarh" target="_blank" size="small" variant="secondary">
            View landing page
          </ButtonLink>
        }
      />
      <TokrieShowcaseManager initial={content} />
    </div>
  );
}
