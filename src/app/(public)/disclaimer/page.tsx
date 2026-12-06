import type {Metadata} from 'next';
import {ProsePage} from '@/components/public/prose';
import {getT} from '@/lib/i18n/server';
import {publicPageMetadata} from '@/lib/seo-server';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('disclaimer', '/disclaimer');
}

export default async function DisclaimerPage() {
  const t = await getT();
  const p = t.pages.disclaimer;
  return <ProsePage title={p.title} crumb={p.crumb} updated={t.common.updatedDate} sections={p.sections} />;
}
