import type {Metadata} from 'next';
import {ProsePage} from '@/components/public/prose';
import {getStaticT} from '@/lib/i18n/server';
import {staticPublicPageMetadata} from '@/lib/seo-server';

export const revalidate = 3600;

export function generateMetadata(): Metadata {
  return staticPublicPageMetadata('privacy', '/privacy');
}

export default function PrivacyPage() {
  const t = getStaticT();
  const p = t.pages.privacy;
  return <ProsePage title={p.title} crumb={p.crumb} description={p.description} updated={t.common.updatedDate} sections={p.sections} />;
}
