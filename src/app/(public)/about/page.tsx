import type {Metadata} from 'next';
import {Grid} from '@astryxdesign/core/Grid';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {ProsePage} from '@/components/public/prose';
import {getT} from '@/lib/i18n/server';
import {publicPageMetadata} from '@/lib/seo-server';
import {CsrAnswers, DefinitionBlock} from '@/components/public/geo-blocks';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('about', '/about');
}

export default async function AboutPage() {
  const t = await getT();
  const p = t.pages.about;
  return (
    <ProsePage
      title={p.title}
      crumb={p.crumb}
      description={p.description}
      sections={p.sections}
      updated={t.common.updatedDate}
      intro={
        <Card padding={6}>
          <DefinitionBlock t={t} />
        </Card>
      }
      aside={
        <VStack gap={4}>
          <CsrAnswers t={t} />
          <Heading level={2}>{p.whoTitle}</Heading>
          <Grid columns={{minWidth: 260, repeat: 'fill'}} gap={4}>
            {p.roles.map((r) => (
              <Card key={r.title} padding={5}>
                <VStack gap={1}>
                  <Text weight="semibold">{r.title}</Text>
                  <Text type="supporting" as="p">
                    {r.text}
                  </Text>
                </VStack>
              </Card>
            ))}
          </Grid>
          <HStack gap={3} wrap="wrap">
            <Button label={p.ctaConcept} variant="primary" href="/concept" />
            <Button label={p.ctaNational} href="/national-context" />
            <Button label={p.ctaProjects} href="/projects" />
          </HStack>
        </VStack>
      }
    />
  );
}
