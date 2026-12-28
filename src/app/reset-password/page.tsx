'use client';

import {Suspense, useState} from 'react';
import Link from 'next/link';
import {useRouter, useSearchParams} from 'next/navigation';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {AlertBanner, SurfaceCard} from '@/components/ui/common';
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
      <div className="flex flex-col gap-4">
        <h1 className="text-title-2-semibold text-text-primary">{r.invalidHeading}</h1>
        <AlertBanner tone="danger" title={r.invalidTitle} />
        <Link href="/forgot-password" className="text-body-medium text-accent-600 hover:underline">
          {r.requestNew}
        </Link>
      </div>
    );
  }

  return (
    <form
      className="flex flex-col gap-4"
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
      }}
    >
      <div className="flex flex-col gap-1">
        <h1 className="text-title-2-semibold text-text-primary">{r.heading}</h1>
        <p className="text-body-2-regular text-text-secondary">{r.intro}</p>
      </div>
      {error ? <AlertBanner tone="danger" title={error} /> : null}
      <Input label={r.newPassword} type="password" value={pw} onChange={setPw} isRequired autoComplete="new-password" />
      <Input label={r.confirm} type="password" value={pw2} onChange={setPw2} isRequired autoComplete="new-password" />
      <Button type="submit" variant="primary" disabled={isLoading}>
        {isLoading ? r.submitting : r.submit}
      </Button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthFrame>
      <SurfaceCard padding="lg">
        <Suspense fallback={null}>
          <ResetForm />
        </Suspense>
      </SurfaceCard>
    </AuthFrame>
  );
}
