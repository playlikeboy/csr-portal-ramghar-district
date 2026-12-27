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
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5 p-3 sm:p-4 lg:p-0">
      <PageHeader
        title="Gallery and hero slider"
        description="Review slides first. Upload or edit only when you need to change a photo."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Gallery manager'}]}
      />
      <GalleryManager items={items} />
    </div>
  );
}
