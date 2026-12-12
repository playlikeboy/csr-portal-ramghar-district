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
import {authClient} from '@/lib/auth-client';
import {useT} from '@/lib/i18n/client';

export function LoginForm({next}: {next?: string}) {
  const router = useRouter();
  const f = useT().auth.loginForm;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const submit = async () => {
    if (!email || !password) {
      setError(f.missing);
      return;
    }
    setIsLoading(true);
    setError(null);
    const res = await authClient.signIn.email({email, password});
    if (res.error) {
      setIsLoading(false);
      setError(res.error.status === 429 ? f.tooMany : f.wrong);
      return;
    }
    router.push(next && next.startsWith('/') && !next.startsWith('//') ? next : '/workspace');
    router.refresh();
  };

  return (
    <Card padding={6} width="100%">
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
  );
}
