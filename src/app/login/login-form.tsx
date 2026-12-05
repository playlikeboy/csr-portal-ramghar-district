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
import {fmt, useT} from '@/lib/i18n/client';

export interface DemoAccount {
  email: string;
  label: string;
  description: string;
}

export function LoginForm({next, demoAccounts, demoPassword}: {next?: string; demoAccounts: DemoAccount[]; demoPassword?: string}) {
  const router = useRouter();
  const f = useT().auth.loginForm;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const submit = async (e?: string, p?: string) => {
    const em = e ?? email;
    const pw = p ?? password;
    if (!em || !pw) {
      setError(f.missing);
      return;
    }
    setIsLoading(true);
    setError(null);
    const res = await authClient.signIn.email({email: em, password: pw});
    if (res.error) {
      setIsLoading(false);
      setError(res.error.status === 429 ? f.tooMany : f.wrong);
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
              <Heading level={1}>{f.heading}</Heading>
              <Text type="supporting">{f.subheading}</Text>
            </VStack>
            {error ? <Banner status="error" title={error} /> : null}
            <TextInput label={f.email} type="email" value={email} onChange={setEmail} autoComplete="username" isRequired size="lg" />
            <TextInput label={f.password} type="password" value={password} onChange={setPassword} autoComplete="current-password" isRequired size="lg" />
            <Button type="submit" variant="primary" size="lg" label={f.submit} isLoading={isLoading} width="100%" />
            <HStack hAlign="between" wrap="wrap" gap={2}>
              <Link href="/forgot-password">{f.forgot}</Link>
              <Link href="/register">{f.register}</Link>
            </HStack>
          </VStack>
        </form>
      </Card>

      {demoAccounts.length > 0 && demoPassword ? (
        <VStack gap={3}>
          <Divider />
          <HStack gap={2} vAlign="center" wrap="wrap">
            <Heading level={2}>{f.demoTitle}</Heading>
            <Badge variant="orange" label={f.demoBadge} />
          </HStack>
          <Text type="supporting">
            {f.demoText}
          </Text>
          <Grid columns={{minWidth: 220, repeat: 'fill'}} gap={2}>
            {demoAccounts.map((a) => (
              <ClickableCard key={a.email} label={fmt(f.signInAs, {role: a.label})} onClick={() => void submit(a.email, demoPassword)}>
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
