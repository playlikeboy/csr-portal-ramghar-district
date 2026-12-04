import type {Metadata} from 'next';
import {redirect} from 'next/navigation';
import {Center} from '@astryxdesign/core/Center';
import {Grid} from '@astryxdesign/core/Grid';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {Heading} from '@astryxdesign/core/Heading';
import {Card} from '@astryxdesign/core/Card';
import {Link} from '@astryxdesign/core/Link';
import {getActor} from '@/server/authz';
import {homeForRole} from '@/server/rbac';
import {isDemoMode} from '@/server/env';
import {BrandMark} from '@/components/shell/brand-mark';
import {LoginForm, type DemoAccount} from './login-form';

export const metadata: Metadata = {title: 'Sign in'};

const DEMO_ACCOUNTS: DemoAccount[] = [
  {email: 'nodal@demo.ramgarh-csr.in', label: 'District CSR nodal officer', description: 'Coordinates reviews, partners and monitoring.'},
  {email: 'authority@demo.ramgarh-csr.in', label: 'Competent authority', description: 'Records approval-for-listing decisions.'},
  {email: 'education@demo.ramgarh-csr.in', label: 'Department submitter', description: 'Education department — proposes projects.'},
  {email: 'education.review@demo.ramgarh-csr.in', label: 'Department reviewer', description: 'Education department — verifies proposals.'},
  {email: 'csr@damodar.demo', label: 'Corporate CSR user', description: 'Fictional company discovering projects.'},
  {email: 'programs@sahyog.demo', label: 'Implementing agency', description: 'Fictional NGO reporting progress.'},
  {email: 'auditor@demo.ramgarh-csr.in', label: 'Auditor (read-only)', description: 'Reads records and the audit trail.'},
  {email: 'admin@demo.ramgarh-csr.in', label: 'System administrator', description: 'Users and master data. No approvals.'},
];

export default async function LoginPage({searchParams}: {searchParams: Promise<{next?: string}>}) {
  const {next} = await searchParams;
  const actor = await getActor();
  if (actor) redirect(homeForRole(actor.role));
  const demo = isDemoMode();

  return (
    <Center axis="both" padding={6} minHeight="100dvh">
      <Grid columns={{minWidth: 320, repeat: 'fit'}} gap={8} maxWidth={1120} width="100%" align="start">
        <VStack gap={5}>
          <HStack gap={2} vAlign="center">
            <BrandMark size={36} />
            <VStack gap={0}>
              <Text weight="bold" size="lg">
                Ramgarh CSR Connect
              </Text>
              <Text type="supporting" size="sm">
                District CSR Partnership, Project Discovery &amp; Impact Monitoring Portal
              </Text>
            </VStack>
          </HStack>
          <Heading level={2} type="display-2">
            One District. One Platform. Measurable Impact.
          </Heading>
          <Text type="large" color="secondary" as="p">
            Departments publish verified development needs. Companies find projects that match their CSR priorities. The district coordinates partnerships and tracks every milestone — transparently.
          </Text>
          <Card variant="muted">
            <VStack gap={2}>
              <Text weight="semibold">Your access depends on your role</Text>
              <Text type="supporting" as="p">
                Accounts for district officials and department users are created by the district team. Companies and implementing agencies can register; access to partner features starts after verification.
              </Text>
              <Link href="/">← Back to the public portal</Link>
            </VStack>
          </Card>
        </VStack>
        <LoginForm next={next} demoAccounts={demo ? DEMO_ACCOUNTS : []} demoPassword={demo ? (process.env.SEED_DEMO_PASSWORD ?? 'Ramgarh@Demo2026') : undefined} />
      </Grid>
    </Center>
  );
}
