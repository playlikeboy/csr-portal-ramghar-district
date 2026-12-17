import type {Metadata} from 'next';
import {Band} from '@/components/public/blocks';
import {GalleryGrid} from '@/components/public/gallery-grid';
import {PageHeader} from '@/components/ui/common';
import {DEFAULT_LOCALE} from '@/lib/i18n/config';
import {getStaticT} from '@/lib/i18n/server';
import {buildPageMetadata} from '@/lib/seo';
import {getPublicGallery} from '@/server/services/portal-content';

export const dynamic = 'force-dynamic';

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    path: '/gallery',
    title: 'Photo Gallery',
    description: 'Photo archive showcasing blocks, public infrastructure, and CSR initiatives across Ramgarh district.',
    locale: DEFAULT_LOCALE,
  });
}

export default async function GalleryPage() {
  const items = await getPublicGallery();
  const t = getStaticT();

  return (
    <Band>
      <PageHeader
        title="Photo Gallery"
        description="Visual highlights from Ramgarh blocks, community assets, and CSR portal initiatives."
        breadcrumbs={[{label: t.common.home, href: '/'}, {label: 'Photo Gallery'}]}
      />
      <GalleryGrid items={items} locale={DEFAULT_LOCALE} />
    </Band>
  );
}
