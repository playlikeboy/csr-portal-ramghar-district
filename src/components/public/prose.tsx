import type {ReactNode} from 'react';
import {VStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {List, ListItem} from '@astryxdesign/core/List';
import {Band} from './blocks';
import {PageHeader} from '@/components/ui/common';
import {fmt, getT} from '@/lib/i18n/server';
import {JsonLd} from '@/components/seo/json-ld';
import {breadcrumbJsonLd} from '@/lib/seo';

export interface ProseSection {
  heading: string;
  paragraphs?: ReactNode[];
  bullets?: Array<{label: string; description?: string}>;
}

/** Simple long-form page (policies, about) built from sections, readable at 70ch. */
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
  /** Shown between the page header and the main card (e.g. a short definition). */
  intro?: ReactNode;
}) {
  const t = await getT();
  return (
    <Band padding={6}>
      <JsonLd data={breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: crumb}])} />
      <PageHeader title={title} description={description} breadcrumbs={[{label: t.common.home, href: '/'}, {label: crumb}]} />
      {intro}
      <Card padding={6}>
        <section className="public-prose-content">
          <VStack gap={5} maxWidth={820}>
          {sections.map((s) => (
            <VStack key={s.heading} gap={2}>
              <Heading level={2}>{s.heading}</Heading>
              {s.paragraphs?.map((p, i) => (
                <Text key={i} as="p" color="secondary" textWrap="pretty">
                  {p}
                </Text>
              ))}
              {s.bullets && s.bullets.length > 0 ? (
                <List>
                  {s.bullets.map((b) => (
                    <ListItem key={b.label} label={b.label} description={b.description ? <Text type="supporting" size="sm">{b.description}</Text> : undefined} />
                  ))}
                </List>
              ) : null}
            </VStack>
          ))}
          {updated ? (
            <Text type="supporting" size="sm">
              {fmt(t.common.updatedNote, {date: updated})}
            </Text>
          ) : null}
          </VStack>
        </section>
      </Card>
      {aside}
    </Band>
  );
}
