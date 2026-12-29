import type {Metadata} from 'next';
import {Band} from '@/components/public/blocks';
import {SuggestForm} from '@/components/public/tools/suggest-form';
import {JsonLd} from '@/components/seo/json-ld';
import {PageHeader} from '@/components/ui/common';
import {getLocale, getT} from '@/lib/i18n/server';
import {breadcrumbJsonLd} from '@/lib/seo';
import {publicPageMetadata} from '@/lib/seo-server';
import {isSuggestionBlock} from '@/lib/suggestion';

export function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('suggest', '/suggest');
}

export default async function SuggestPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const [sp, t, locale] = await Promise.all([searchParams, getT(), getLocale()]);
  const asked = Array.isArray(sp.block) ? sp.block[0] : sp.block;
  const name = locale === 'hi' ? 'ज़रूरत बताएँ' : 'Suggest a need';
  return (
    <Band>
      <JsonLd data={breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name}])} />
      <PageHeader
        title={name}
        description={locale === 'hi' ? 'ज़िला CSR प्रकोष्ठ को बताएँ कि आपके इलाके को क्या चाहिए।' : 'Tell the District CSR Cell what your area needs.'}
        breadcrumbs={[{label: t.common.home, href: '/'}, {label: name}]}
      />
      <SuggestForm locale={locale} initialBlock={isSuggestionBlock(asked) ? asked : undefined} />
    </Band>
  );
}
