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
import {LoginForm} from './login-form';
import {LanguageSwitcher} from '@/components/i18n/language-switcher';
import {getT} from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return {title: (await getT()).auth.login.metaTitle};
}

export default async function LoginPage({searchParams}: {searchParams: Promise<{next?: string}>}) {
  const {next} = await searchParams;
  const actor = await getActor();
  if (actor) redirect(homeForRole(actor.role));
  const demo = isDemoMode();
  const l = (await getT()).auth.login;

  return (
    <Center axis="both" padding={6} minHeight="100dvh">
      <Grid columns={{minWidth: 320, repeat: 'fit'}} gap={8} maxWidth={1120} width="100%" align="start">
        <VStack gap={5}>
          <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
            <HStack gap={2} vAlign="center">
              <BrandMark size={36} />
              <VStack gap={0}>
                <Text weight="bold" size="lg">
                  Ramgarh CSR Connect
                </Text>
                <Text type="supporting" size="sm">
                  {l.subtitle}
                </Text>
              </VStack>
            </HStack>
            <LanguageSwitcher />
          </HStack>
          <Heading level={2} type="display-2">
            {l.headline}
          </Heading>
          <Text type="large" color="secondary" as="p">
            {l.intro}
          </Text>
          <Card variant="muted">
            <VStack gap={2}>
              <Text weight="semibold">{l.roleTitle}</Text>
              <Text type="supporting" as="p">
                {l.roleText}
              </Text>
              <Link href="/">{l.back}</Link>
            </VStack>
          </Card>
        </VStack>
        <LoginForm next={next} demoAccounts={demo ? l.demoAccounts : []} demoPassword={demo ? (process.env.SEED_DEMO_PASSWORD ?? 'Ramgarh@Demo2026') : undefined} />
      </Grid>
    </Center>
  );
}
