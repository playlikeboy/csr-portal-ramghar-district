'use client';

import {useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {AlertBanner, SurfaceCard} from '@/components/ui/common';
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
    <SurfaceCard padding="lg">
      <form
        className="flex flex-col gap-4"
        onSubmit={(ev) => {
          ev.preventDefault();
          void submit();
        }}
      >
        <div className="flex flex-col gap-1">
          <h2 className="text-title-2-semibold text-text-primary">{f.heading}</h2>
          <p className="text-body-2-regular text-text-secondary">{f.subheading}</p>
        </div>
        {error ? <AlertBanner tone="danger" title={error} /> : null}
        <Input label={f.email} type="email" value={email} onChange={setEmail} autoComplete="username" isRequired />
        <Input label={f.password} type="password" value={password} onChange={setPassword} autoComplete="current-password" isRequired />
        <Button type="submit" variant="primary" disabled={isLoading} className="w-full justify-center">
          {isLoading ? 'Signing in…' : f.submit}
        </Button>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-body-2-medium">
          <Link href="/forgot-password" className="text-accent-600 hover:underline">
            {f.forgot}
          </Link>
          <Link href="/register" className="text-accent-600 hover:underline">
            {f.register}
          </Link>
        </div>
      </form>
    </SurfaceCard>
  );
}
