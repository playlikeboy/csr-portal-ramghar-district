import type {Metadata} from 'next';
import {Band} from '@/components/public/blocks';
import {NothingYet} from '@/components/public/nothing-yet';
import {Illustration, PageDecor} from '@/components/illustrations';
import {GalleryGrid} from '@/components/public/gallery-grid';
import {JsonLd} from '@/components/seo/json-ld';
import {PageHeader} from '@/components/ui/common';
import {getLocale, getT} from '@/lib/i18n/server';
import {breadcrumbJsonLd, collectionPageJsonLd} from '@/lib/seo';
import {publicPageMetadata} from '@/lib/seo-server';
import {getPublicGallery} from '@/server/services/portal-content';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('gallery', '/gallery');
}

export default async function GalleryPage() {
  const items = await getPublicGallery();
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const seo = t.seo.gallery;
  const inLanguage = locale === 'hi' ? 'hi-IN' : 'en-IN';

  return (
    <Band>
      <JsonLd
        data={[
          breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: seo.title}]),
          collectionPageJsonLd({path: '/gallery', name: seo.title, description: seo.description, inLanguage}),
        ]}
      />
      <div className="relative overflow-hidden">
        <PageDecor corners={false} className="opacity-80" />
        <div className="relative flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <PageHeader
            title={locale === 'hi' ? 'फ़ोटो गैलरी' : 'Photo Gallery'}
            description={seo.description}
            breadcrumbs={[{label: t.common.home, href: '/'}, {label: locale === 'hi' ? 'फ़ोटो गैलरी' : 'Photo Gallery'}]}
            className="min-w-0 flex-1"
          />
          <span className="flex items-center gap-2" aria-hidden="true">
            <Illustration src="/illustrations/nature/houses.svg" alt="" aria-hidden width={48} height={48} className="h-12 w-12 object-contain" />
            <Illustration src="/illustrations/scenes/gallery-photos.svg" alt="" aria-hidden width={96} height={64} className="h-14 w-auto object-contain" />
          </span>
        </div>
      </div>
      {items.length > 0 ? <GalleryGrid items={items} locale={locale} /> : <NothingYet kind="gallery" t={t} />}
    </Band>
  );
}
