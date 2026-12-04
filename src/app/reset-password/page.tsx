'use client';

import {Suspense, useState} from 'react';
import {useRouter, useSearchParams} from 'next/navigation';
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

function ResetForm() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get('token');
  const linkError = params.get('error');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  if (!token || linkError) {
    return (
      <VStack gap={3}>
        <Heading level={1}>This reset link is not valid</Heading>
        <Banner status="error" title="The link is missing, expired or already used." />
        <Link href="/forgot-password">Request a new link</Link>
      </VStack>
    );
  }

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (pw.length < 10 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return setError('Use at least 10 characters, with letters and numbers.');
        if (pw !== pw2) return setError('Passwords do not match.');
        setIsLoading(true);
        setError(null);
        const res = await authClient.resetPassword({newPassword: pw, token});
        setIsLoading(false);
        if (res.error) return setError('The link has expired or was already used. Request a new one.');
        router.push('/login?reset=1');
      }}>
      <VStack gap={4}>
        <VStack gap={1}>
          <Heading level={1}>Choose a new password</Heading>
          <Text type="supporting">At least 10 characters, with letters and numbers.</Text>
        </VStack>
        {error ? <Banner status="error" title={error} /> : null}
        <TextInput label="New password" type="password" value={pw} onChange={setPw} isRequired autoComplete="new-password" size="lg" />
        <TextInput label="Confirm new password" type="password" value={pw2} onChange={setPw2} isRequired autoComplete="new-password" size="lg" />
        <Button type="submit" variant="primary" size="lg" label="Set new password" isLoading={isLoading} />
      </VStack>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthFrame>
      <Card padding={6}>
        <Suspense fallback={null}>
          <ResetForm />
        </Suspense>
      </Card>
    </AuthFrame>
  );
}
