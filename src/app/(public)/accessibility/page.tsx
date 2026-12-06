import type {Metadata} from 'next';
import {Link} from '@astryxdesign/core/Link';
import {ProsePage} from '@/components/public/prose';
import {getT} from '@/lib/i18n/server';
import {publicPageMetadata} from '@/lib/seo-server';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('accessibility', '/accessibility');
}

export default async function AccessibilityPage() {
  const t = await getT();
  const p = t.pages.accessibility;
  return (
    <ProsePage
      title={p.title}
      crumb={p.crumb}
      description={p.description}
      updated={t.common.updatedDate}
      sections={[
        ...p.sections,
        {
          heading: p.report.heading,
          paragraphs: [
            <>
              {p.report.before}
              <Link href="/contact?topic=ACCESSIBILITY">{p.report.link}</Link>
              {p.report.after}
            </>,
          ],
        },
      ]}
    />
  );
}
