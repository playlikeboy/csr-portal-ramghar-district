'use client';

import {useState} from 'react';
import {VStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Button} from '@astryxdesign/core/Button';
import {Banner} from '@astryxdesign/core/Banner';
import {Link} from '@astryxdesign/core/Link';
import {authClient} from '@/lib/auth-client';
import {AuthFrame} from '@/components/public/auth-frame';
import {useT} from '@/lib/i18n/client';

export default function ForgotPasswordPage() {
  const f = useT().auth.forgot;
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <AuthFrame>
      <Card padding={6}>
        {done ? (
          <VStack gap={3}>
            <Heading level={1}>{f.doneHeading}</Heading>
            <Banner
              status="info"
              title={f.doneTitle}
              description={f.doneText}
            />
            <Link href="/login">{f.back}</Link>
          </VStack>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!email) return setError(f.missing);
              setIsLoading(true);
              setError(null);
              const res = await authClient.requestPasswordReset({email, redirectTo: '/reset-password'});
              setIsLoading(false);
              if (res.error && res.error.status === 429) setError(f.tooMany);
              else setDone(true); // Same message whether or not the account exists.
            }}>
            <VStack gap={4}>
              <VStack gap={1}>
                <Heading level={1}>{f.heading}</Heading>
                <Text type="supporting">{f.intro}</Text>
              </VStack>
              {error ? <Banner status="error" title={error} /> : null}
              <TextInput label={f.email} type="email" value={email} onChange={setEmail} isRequired autoComplete="email" size="lg" />
              <Button type="submit" variant="primary" size="lg" label={f.submit} isLoading={isLoading} />
              <Link href="/login">{f.back}</Link>
            </VStack>
          </form>
        )}
      </Card>
    </AuthFrame>
  );
}
