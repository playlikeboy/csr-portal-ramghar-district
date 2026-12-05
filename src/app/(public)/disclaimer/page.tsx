import type {Metadata} from 'next';
import {ProsePage} from '@/components/public/prose';
import {getT} from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return {title: (await getT()).pages.disclaimer.metaTitle};
}

export default async function DisclaimerPage() {
  const t = await getT();
  const p = t.pages.disclaimer;
  return <ProsePage title={p.title} crumb={p.crumb} updated={t.common.updatedDate} sections={p.sections} />;
}
