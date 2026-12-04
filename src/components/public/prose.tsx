import type {ReactNode} from 'react';
import {VStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {List, ListItem} from '@astryxdesign/core/List';
import {Band} from './blocks';
import {PageHeader} from '@/components/ui/common';

export interface ProseSection {
  heading: string;
  paragraphs?: ReactNode[];
  bullets?: Array<{label: string; description?: string}>;
}

/** Simple long-form page (policies, about) built from sections, readable at 70ch. */
export function ProsePage({title, description, crumb, updated, sections, aside}: {title: string; description?: string; crumb: string; updated?: string; sections: ProseSection[]; aside?: ReactNode}) {
  return (
    <Band padding={6}>
      <PageHeader title={title} description={description} breadcrumbs={[{label: 'Home', href: '/'}, {label: crumb}]} />
      <Card padding={6}>
        <VStack gap={6} maxWidth={760}>
          {sections.map((s) => (
            <VStack key={s.heading} gap={2}>
              <Heading level={2}>{s.heading}</Heading>
              {s.paragraphs?.map((p, i) => (
                <Text key={i} as="p" color="secondary" textWrap="pretty">
                  {p}
                </Text>
              ))}
              {s.bullets ? (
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
              Last updated {updated}. This is a draft prepared for the proposed portal and requires review by the district administration before adoption.
            </Text>
          ) : null}
        </VStack>
      </Card>
      {aside}
    </Band>
  );
}
