import type {ReactNode} from 'react';
import {Band} from './blocks';
import {PageHeader, PortalPanel} from '@/components/ui/common';
import {DEFAULT_LOCALE} from '@/lib/i18n/config';
import {fmt, getStaticT} from '@/lib/i18n/server';
import {JsonLd} from '@/components/seo/json-ld';
import {breadcrumbJsonLd} from '@/lib/seo';
import {ProseDisclosure} from './prose-disclosure';

export interface ProseSection {
  heading: string;
  paragraphs?: ReactNode[];
  bullets?: Array<{label: string; description?: string}>;
}

/** Long-form page organized with top summary highlights + accessible expandable Accordions (zero info removed). */
export function ProsePage({
  title,
  description,
  crumb,
  updated,
  sections,
  aside,
  intro,
}: {
  title: string;
  description?: string;
  crumb: string;
  updated?: string;
  sections: ProseSection[];
  aside?: ReactNode;
  intro?: ReactNode;
}) {
  const t = getStaticT(DEFAULT_LOCALE);
  const items = sections.map((s, idx) => ({
    id: `sec-${idx}`,
    heading: s.heading,
    preview: typeof s.paragraphs?.[0] === 'string' ? s.paragraphs[0] : s.bullets?.[0]?.label,
    paragraphs: s.paragraphs,
    bullets: s.bullets,
  }));

  return (
    <Band>
      <JsonLd data={breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: crumb}])} />
      <PageHeader title={title} description={description} breadcrumbs={[{label: t.common.home, href: '/'}, {label: crumb}]} />
      {intro}
      <PortalPanel title={crumb} padding="lg">
        <ProseDisclosure items={items} />
        {updated ? (
          <p className="mt-5 border-t border-separator-border pt-4 text-caption-1-regular text-text-tertiary">
            {fmt(t.common.updatedNote, {date: updated})}
          </p>
        ) : null}
      </PortalPanel>
      {aside}
    </Band>
  );
}
