import type {Metadata} from 'next';
import {ProsePage} from '@/components/public/prose';
import {getStaticT} from '@/lib/i18n/server';
import {staticPublicPageMetadata} from '@/lib/seo-server';

export const revalidate = 3600;

export function generateMetadata(): Metadata {
  return staticPublicPageMetadata('terms', '/terms');
}

export default function TermsPage() {
  const t = getStaticT();
  const p = t.pages.terms;
  return <ProsePage title={p.title} crumb={p.crumb} description={p.description} updated={t.common.updatedDate} sections={p.sections} />;
}
