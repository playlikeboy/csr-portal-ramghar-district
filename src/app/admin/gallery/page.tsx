import type {Metadata} from 'next';
import {GalleryManager} from '@/components/admin/gallery-manager';
import {PageHeader} from '@/components/ui/common';
import {requirePageActor} from '@/server/authz';
import {getAdminGallery} from '@/server/services/portal-content';

export const metadata: Metadata = {title: 'Gallery manager'};

export default async function AdminGalleryPage() {
  await requirePageActor({workspace: 'admin', permission: 'content.manage', next: '/admin/gallery'});
  const items = await getAdminGallery();

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
      <PageHeader
        title="Gallery & Hero Slider Manager"
        description="Upload district photographs, assign blocks, and choose which slides appear in the homepage hero banner."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Gallery manager'}]}
      />
      <GalleryManager items={items} />
    </div>
  );
}
