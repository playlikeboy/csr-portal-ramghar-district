import type {Metadata} from 'next';
import Link from 'next/link';
import {ProsePage} from '@/components/public/prose';
import {getStaticT} from '@/lib/i18n/server';
import {staticPublicPageMetadata} from '@/lib/seo-server';

export const revalidate = 3600;

export function generateMetadata(): Metadata {
  return staticPublicPageMetadata('accessibility', '/accessibility');
}

export default function AccessibilityPage() {
  const t = getStaticT();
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
              <Link href="/contact?topic=ACCESSIBILITY" className="font-medium text-accent-600 hover:underline">
                {p.report.link}
              </Link>
              {p.report.after}
            </>,
          ],
        },
      ]}
    />
  );
}
