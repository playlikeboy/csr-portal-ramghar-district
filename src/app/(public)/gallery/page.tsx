import type {Metadata} from 'next';
import {Band} from '@/components/public/blocks';
import {GalleryGrid} from '@/components/public/gallery-grid';
import {PageHeader} from '@/components/ui/common';
import {getLocale, getT} from '@/lib/i18n/server';
import {buildPageMetadata} from '@/lib/seo';
import {getPublicGallery} from '@/server/services/portal-content';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return buildPageMetadata({
    path: '/gallery',
    title: locale === 'hi' ? 'फ़ोटो गैलरी' : 'Photo Gallery',
    description:
      locale === 'hi'
        ? 'रामगढ़ ज़िले में विभिन्न प्रखंडों, विकास स्थलों और CSR पहलों की फ़ोटो गैलरी।'
        : 'Photo archive showcasing blocks, public infrastructure, and CSR initiatives across Ramgarh district.',
    locale,
  });
}

export default async function GalleryPage() {
  const [items, t, locale] = await Promise.all([getPublicGallery(), getT(), getLocale()]);
  const isHi = locale === 'hi';

  return (
    <Band>
      <PageHeader
        title={isHi ? 'फ़ोटो गैलरी' : 'Photo Gallery'}
        description={
          isHi
            ? 'रामगढ़ के प्रखंडों, विकास स्थलों और CSR पहलों का दृश्य संग्रह।'
            : 'Visual highlights from Ramgarh blocks, community assets, and CSR portal initiatives.'
        }
        breadcrumbs={[{label: t.common.home, href: '/'}, {label: isHi ? 'फ़ोटो गैलरी' : 'Photo Gallery'}]}
      />

      <GalleryGrid items={items} locale={locale} />
    </Band>
  );
}
