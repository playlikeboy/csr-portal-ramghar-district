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

export const metadata: Metadata = {title: 'Contact the District CSR Cell'};

export default async function ContactPage({searchParams}: {searchParams: Promise<{topic?: string}>}) {
  const {topic} = await searchParams;
  return (
    <Band padding={6}>
      <PageHeader
        title="Contact the District CSR Cell"
        description="Questions about a project, a partnership, a data error or accessibility. Messages go to the District CSR Cell, DC Office, Ramgarh."
        breadcrumbs={[{label: 'Home', href: '/'}, {label: 'Contact'}]}
      />
      <Grid columns={{minWidth: 320, repeat: 'fit'}} gap={6} align="start">
        <Card padding={6}>
          <ContactForm defaultSubject={topic} />
        </Card>
        <VStack gap={4}>
          <Card padding={5}>
            <VStack gap={2}>
              <Heading level={2}>Before you write</Heading>
              <Text as="p" color="secondary">
                Companies ready to explore a project can <Link href="/register">register their organization</Link> and express interest directly — that is the
                fastest route to a conversation with the district team.
              </Text>
              <Text as="p" color="secondary">
                To correct a figure, mention the project reference (for example RGH-CSR-2026-0001) and the source of the correct value.
              </Text>
            </VStack>
          </Card>
          <Card padding={5} variant="muted">
            <VStack gap={2}>
              <Heading level={2}>Official channels</Heading>
              <Text as="p" color="secondary">
                Office of the Deputy Commissioner, Ramgarh, Jharkhand. For official correspondence, use the contact details published on the{' '}
                <Link href="https://ramgarh.nic.in" target="_blank">
                  district website
                </Link>
                .
              </Text>
              <Text type="supporting" size="sm" as="p">
                This form does not replace grievance redressal or RTI procedures.
              </Text>
            </VStack>
          </Card>
        </VStack>
      </Grid>
    </Band>
  );
}
