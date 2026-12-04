'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Text} from '@astryxdesign/core/Text';
import {Heading} from '@astryxdesign/core/Heading';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Button} from '@astryxdesign/core/Button';
import {Link} from '@astryxdesign/core/Link';
import {Banner} from '@astryxdesign/core/Banner';
import {Divider} from '@astryxdesign/core/Divider';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Grid} from '@astryxdesign/core/Grid';
import {Badge} from '@astryxdesign/core/Badge';
import {authClient} from '@/lib/auth-client';

export interface DemoAccount {
  email: string;
  label: string;
  description: string;
}

export function LoginForm({next, demoAccounts, demoPassword}: {next?: string; demoAccounts: DemoAccount[]; demoPassword?: string}) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const submit = async (e?: string, p?: string) => {
    const em = e ?? email;
    const pw = p ?? password;
    if (!em || !pw) {
      setError('Enter your email address and password.');
      return;
    }
    setIsLoading(true);
    setError(null);
    const res = await authClient.signIn.email({email: em, password: pw});
    if (res.error) {
      setIsLoading(false);
      setError(res.error.status === 429 ? 'Too many attempts. Wait a minute and try again.' : 'The email or password is incorrect, or the account is inactive.');
      return;
    }
    router.push(next && next.startsWith('/') && !next.startsWith('//') ? next : '/workspace');
    router.refresh();
  };

  return (
    <VStack gap={6} width="100%">
      <Card padding={6}>
        <form
          onSubmit={(ev) => {
            ev.preventDefault();
            void submit();
          }}>
          <VStack gap={4}>
            <VStack gap={1}>
              <Heading level={1}>Sign in</Heading>
              <Text type="supporting">For district officials, department users, companies and implementing agencies.</Text>
            </VStack>
            {error ? <Banner status="error" title={error} /> : null}
            <TextInput label="Email address" type="email" value={email} onChange={setEmail} autoComplete="username" isRequired size="lg" />
            <TextInput label="Password" type="password" value={password} onChange={setPassword} autoComplete="current-password" isRequired size="lg" />
            <Button type="submit" variant="primary" size="lg" label="Sign in" isLoading={isLoading} width="100%" />
            <HStack hAlign="between" wrap="wrap" gap={2}>
              <Link href="/forgot-password">Forgot password?</Link>
              <Link href="/register">Register your organization</Link>
            </HStack>
          </VStack>
        </form>
      </Card>

      {demoAccounts.length > 0 && demoPassword ? (
        <VStack gap={3}>
          <Divider />
          <HStack gap={2} vAlign="center" wrap="wrap">
            <Heading level={2}>Explore as a demo user</Heading>
            <Badge variant="orange" label="Demo environment only" />
          </HStack>
          <Text type="supporting">
            Each card signs you in as a fictional user with that role, so you can walk the full workflow end-to-end. These accounts exist only in the demonstration database.
          </Text>
          <Grid columns={{minWidth: 220, repeat: 'fill'}} gap={2}>
            {demoAccounts.map((a) => (
              <ClickableCard key={a.email} label={`Sign in as ${a.label}`} onClick={() => void submit(a.email, demoPassword)}>
                <VStack gap={0.5}>
                  <Text weight="semibold">{a.label}</Text>
                  <Text type="supporting" size="sm">
                    {a.description}
                  </Text>
                </VStack>
              </ClickableCard>
            ))}
          </Grid>
        </VStack>
      ) : null}
    </VStack>
  );
}
