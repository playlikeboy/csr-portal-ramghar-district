import type {ReactNode} from 'react';
import {Band} from './blocks';
import {PageHeader, SurfaceCard} from '@/components/ui/common';
import {fmt, getT} from '@/lib/i18n/server';
import {JsonLd} from '@/components/seo/json-ld';
import {breadcrumbJsonLd} from '@/lib/seo';

export interface ProseSection {
  heading: string;
  paragraphs?: ReactNode[];
  bullets?: Array<{label: string; description?: string}>;
}

/** Simple long-form page (policies, about) built from sections using BoardUI tokens. */
export async function ProsePage({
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
  const t = await getT();
  return (
    <Band>
      <JsonLd data={breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: crumb}])} />
      <PageHeader title={title} description={description} breadcrumbs={[{label: t.common.home, href: '/'}, {label: crumb}]} />
      {intro}
      <SurfaceCard padding="lg">
        <div className="flex max-w-3xl flex-col gap-6">
          {sections.map((s) => (
            <section key={s.heading} className="flex flex-col gap-2.5">
              <h2 className="text-title-3-semibold text-text-primary">{s.heading}</h2>
              {s.paragraphs?.map((p, i) => (
                <p key={i} className="text-body-regular leading-relaxed text-text-secondary">
                  {p}
                </p>
              ))}
              {s.bullets && s.bullets.length > 0 ? (
                <ul className="flex flex-col gap-2 border-s-2 border-separator-border ps-4">
                  {s.bullets.map((b) => (
                    <li key={b.label} className="flex flex-col gap-0.5">
                      <span className="text-body-medium text-text-primary">{b.label}</span>
                      {b.description ? <span className="text-body-2-regular text-text-secondary">{b.description}</span> : null}
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
          {updated ? (
            <p className="border-t border-separator-border pt-4 text-caption-1-regular text-text-tertiary">
              {fmt(t.common.updatedNote, {date: updated})}
            </p>
          ) : null}
        </div>
      </SurfaceCard>
      {aside}
    </Band>
  );
}
