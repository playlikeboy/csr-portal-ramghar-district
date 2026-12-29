import type {Metadata} from 'next';
import {Band} from '@/components/public/blocks';
import {SchemeBoard} from '@/components/public/schemes/scheme-board';
import {Illustration, PageDecor} from '@/components/illustrations';
import {EmptyStateCard, PageHeader} from '@/components/ui/common';
import {getLocale, getT} from '@/lib/i18n/server';
import {breadcrumbJsonLd, collectionPageJsonLd} from '@/lib/seo';
import {publicPageMetadata} from '@/lib/seo-server';
import {JsonLd} from '@/components/seo/json-ld';
import {getPublicSchemes} from '@/server/services/gov-schemes';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('schemes', '/schemes');
}

/** Government schemes people can apply for. Officers edit the list in /admin/schemes. CSR projects are on /projects. */
export default async function SchemesPage() {
  const [schemes, t, locale] = await Promise.all([getPublicSchemes(), getT(), getLocale()]);
  const isHi = locale === 'hi';
  const crumb = isHi ? 'योजनाएँ' : 'Schemes';

  return (
    <Band>
      <JsonLd
        data={[
          breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: crumb}]),
          collectionPageJsonLd({
            path: '/schemes',
            name: t.seo.schemes.title,
            description: t.seo.schemes.description,
            inLanguage: isHi ? 'hi-IN' : 'en-IN',
          }),
        ]}
      />
      <div className="relative overflow-hidden">
        <PageDecor corners={false} className="opacity-80" />
        <div className="relative flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <PageHeader
            title={isHi ? 'सरकारी योजनाएँ' : 'Government schemes'}
            description={isHi ? 'रामगढ़ के लोगों के लिए केंद्र और राज्य की योजनाएँ।' : 'Central and state schemes for the people of Ramgarh.'}
            breadcrumbs={[{label: t.common.home, href: '/'}, {label: crumb}]}
            className="min-w-0 flex-1"
          />
          <Illustration
            src="/illustrations/scenes/schemes-support.svg"
            alt=""
            aria-hidden
            width={240}
            height={150}
            className="mx-auto hidden h-24 w-auto object-contain lg:block"
          />
        </div>
      </div>

      {schemes.length === 0 ? (
        <EmptyStateCard
          title={isHi ? 'अभी कोई योजना नहीं है' : 'No schemes yet'}
          description={isHi ? 'सरकारी योजनाएँ यहाँ दिखेंगी।' : 'Government schemes will appear here.'}
          illustration="growth"
        />
      ) : (
        <SchemeBoard schemes={schemes} isHi={isHi} />
      )}
    </Band>
  );
}
