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

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <AuthFrame>
      <Card padding={6}>
        {done ? (
          <VStack gap={3}>
            <Heading level={1}>Check your email</Heading>
            <Banner
              status="info"
              title="If an account exists for that address, a reset link has been sent."
              description="The link expires in 30 minutes. If email delivery is not yet configured on this server, no email will arrive — ask the district administrator to reset your password instead."
            />
            <Link href="/login">Back to sign in</Link>
          </VStack>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!email) return setError('Enter your email address.');
              setIsLoading(true);
              setError(null);
              const res = await authClient.requestPasswordReset({email, redirectTo: '/reset-password'});
              setIsLoading(false);
              if (res.error && res.error.status === 429) setError('Too many requests. Wait a few minutes and try again.');
              else setDone(true); // Same message whether or not the account exists.
            }}>
            <VStack gap={4}>
              <VStack gap={1}>
                <Heading level={1}>Reset your password</Heading>
                <Text type="supporting">Enter the email address you sign in with. We will send a link to choose a new password.</Text>
              </VStack>
              {error ? <Banner status="error" title={error} /> : null}
              <TextInput label="Email address" type="email" value={email} onChange={setEmail} isRequired autoComplete="email" size="lg" />
              <Button type="submit" variant="primary" size="lg" label="Send reset link" isLoading={isLoading} />
              <Link href="/login">Back to sign in</Link>
            </VStack>
          </form>
        )}
      </Card>
    </AuthFrame>
  );
}
