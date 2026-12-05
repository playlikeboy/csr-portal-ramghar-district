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
import {useT} from '@/lib/i18n/client';

function ResetForm() {
  const r = useT().auth.reset;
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
        <Heading level={1}>{r.invalidHeading}</Heading>
        <Banner status="error" title={r.invalidTitle} />
        <Link href="/forgot-password">{r.requestNew}</Link>
      </VStack>
    );
  }

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (pw.length < 10 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return setError(r.weak);
        if (pw !== pw2) return setError(r.mismatch);
        setIsLoading(true);
        setError(null);
        const res = await authClient.resetPassword({newPassword: pw, token});
        setIsLoading(false);
        if (res.error) return setError(r.expired);
        router.push('/login?reset=1');
      }}>
      <VStack gap={4}>
        <VStack gap={1}>
          <Heading level={1}>{r.heading}</Heading>
          <Text type="supporting">{r.intro}</Text>
        </VStack>
        {error ? <Banner status="error" title={error} /> : null}
        <TextInput label={r.newPassword} type="password" value={pw} onChange={setPw} isRequired autoComplete="new-password" size="lg" />
        <TextInput label={r.confirm} type="password" value={pw2} onChange={setPw2} isRequired autoComplete="new-password" size="lg" />
        <Button type="submit" variant="primary" size="lg" label={r.submit} isLoading={isLoading} />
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
