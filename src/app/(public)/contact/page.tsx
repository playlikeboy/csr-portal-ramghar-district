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
import {eq} from 'drizzle-orm';
import {getDb, schema} from '@/server/db';
import {publicPageMetadata} from '@/lib/seo-server';
import {JsonLd} from '@/components/seo/json-ld';
import {breadcrumbJsonLd} from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('contact', '/contact');
}

export default async function ContactPage({searchParams}: {searchParams: Promise<{topic?: string}>}) {
  const [{topic}, t, supportNote] = await Promise.all([
    searchParams,
    getT(),
    // "Support contact note" from System settings (support_contact_note); hidden when empty.
    getDb()
      .select({value: schema.systemSetting.value})
      .from(schema.systemSetting)
      .where(eq(schema.systemSetting.key, 'support_contact_note'))
      .then((r) => (typeof r[0]?.value === 'string' ? r[0].value.trim() : ''))
      .catch(() => ''),
  ]);
  const c = t.pages.contact;
  return (
    <Band padding={6}>
      <JsonLd data={breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: c.crumb}])} />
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
              {supportNote ? (
                <Text as="p" color="secondary">
                  {supportNote}
                </Text>
              ) : null}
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
