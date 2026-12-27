import type {Metadata} from 'next';
import {Band} from '@/components/public/blocks';
import {Illustration, PageDecor} from '@/components/illustrations';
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
      <div className="relative overflow-hidden">
        <PageDecor corners={false} className="opacity-80" />
        <div className="relative flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <PageHeader
            title="Photo Gallery"
            description="Visual highlights from Ramgarh blocks, community assets, and CSR portal initiatives."
            breadcrumbs={[{label: t.common.home, href: '/'}, {label: 'Photo Gallery'}]}
            className="min-w-0 flex-1"
          />
          <span className="flex items-center gap-2" aria-hidden="true">
            <Illustration src="/illustrations/nature/houses.svg" alt="" aria-hidden width={48} height={48} className="h-12 w-12 object-contain" />
            <Illustration src="/illustrations/city/cityscape.svg" alt="" aria-hidden width={96} height={64} className="h-14 w-auto object-contain" />
          </span>
        </div>
      </div>
      <GalleryGrid items={items} locale={DEFAULT_LOCALE} />
    </Band>
  );
}
