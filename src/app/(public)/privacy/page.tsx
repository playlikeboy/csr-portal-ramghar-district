import type {Metadata} from 'next';
import {ProsePage} from '@/components/public/prose';
import {getT} from '@/lib/i18n/server';
import {publicPageMetadata} from '@/lib/seo-server';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('privacy', '/privacy');
}

export default async function PrivacyPage() {
  const t = await getT();
  const p = t.pages.privacy;
  return <ProsePage title={p.title} crumb={p.crumb} description={p.description} updated={t.common.updatedDate} sections={p.sections} />;
}
