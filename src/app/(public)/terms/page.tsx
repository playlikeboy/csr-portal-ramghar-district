import type {Metadata} from 'next';
import {ProsePage} from '@/components/public/prose';
import {getT} from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return {title: (await getT()).pages.terms.metaTitle};
}

export default async function TermsPage() {
  const t = await getT();
  const p = t.pages.terms;
  return <ProsePage title={p.title} crumb={p.crumb} description={p.description} updated={t.common.updatedDate} sections={p.sections} />;
}
