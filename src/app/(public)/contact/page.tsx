import type {Metadata} from 'next';
import {Grid} from '@astryxdesign/core/Grid';
import {VStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Text} from '@astryxdesign/core/Text';
import {Heading} from '@astryxdesign/core/Heading';
import {Link} from '@astryxdesign/core/Link';
import {Band} from '@/components/public/blocks';
import {PageHeader} from '@/components/ui/common';
import {ContactForm} from '@/components/public/contact-form';
import {getT} from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return {title: (await getT()).pages.contact.metaTitle};
}

export default async function ContactPage({searchParams}: {searchParams: Promise<{topic?: string}>}) {
  const [{topic}, t] = await Promise.all([searchParams, getT()]);
  const c = t.pages.contact;
  return (
    <Band padding={6}>
      <PageHeader
        title={c.title}
        description={c.description}
        breadcrumbs={[{label: t.common.home, href: '/'}, {label: c.crumb}]}
      />
      <Grid columns={{minWidth: 320, repeat: 'fit'}} gap={6} align="start">
        <Card padding={6}>
          <ContactForm defaultSubject={topic} />
        </Card>
        <VStack gap={4}>
          <Card padding={5}>
            <VStack gap={2}>
              <Heading level={2}>{c.beforeTitle}</Heading>
              <Text as="p" color="secondary">
                {c.registerBefore}
                <Link href="/register">{c.registerLink}</Link>
                {c.registerAfter}
              </Text>
              <Text as="p" color="secondary">
                {c.correction}
              </Text>
            </VStack>
          </Card>
          <Card padding={5} variant="muted">
            <VStack gap={2}>
              <Heading level={2}>{c.officialTitle}</Heading>
              <Text as="p" color="secondary">
                {c.officialBefore}
                <Link href="https://ramgarh.nic.in" target="_blank">
                  {c.officialLink}
                </Link>
                {c.officialAfter}
              </Text>
              <Text type="supporting" size="sm" as="p">
                {c.notGrievance}
              </Text>
            </VStack>
          </Card>
        </VStack>
      </Grid>
    </Band>
  );
}
