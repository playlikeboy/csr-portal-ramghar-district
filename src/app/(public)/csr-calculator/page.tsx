import type {Metadata} from 'next';
import {Band} from '@/components/public/blocks';
import {CsrCalculator} from '@/components/public/tools/csr-calculator';
import {JsonLd} from '@/components/seo/json-ld';
import {PageHeader} from '@/components/ui/common';
import {getLocale, getT} from '@/lib/i18n/server';
import {breadcrumbJsonLd} from '@/lib/seo';
import {publicPageMetadata} from '@/lib/seo-server';
import {getPublicProjectRows} from '@/server/services/public';

const MAX_PROFIT_CR = 1_00_000;

export function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('csrCalculator', '/csr-calculator');
}

function startProfit(value: string | string[] | undefined): number | undefined {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return n > 0 && n <= MAX_PROFIT_CR ? n : undefined;
}

export default async function CsrCalculatorPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const [sp, t, locale, rows] = await Promise.all([searchParams, getT(), getLocale(), getPublicProjectRows()]);
  const name = locale === 'hi' ? 'CSR कैलकुलेटर' : 'CSR calculator';
  return (
    <Band>
      <JsonLd data={breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name}])} />
      <PageHeader
        title={name}
        description={locale === 'hi' ? 'देखें कि आपकी कंपनी को इस वर्ष कितना CSR खर्च करना है।' : 'See what your company must spend on CSR this year.'}
        breadcrumbs={[{label: t.common.home, href: '/'}, {label: name}]}
      />
      <CsrCalculator locale={locale} initialProfit={startProfit(sp.profit)} hasProjects={rows.length > 0} />
    </Band>
  );
}
