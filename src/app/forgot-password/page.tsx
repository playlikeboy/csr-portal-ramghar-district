'use client';

import {useState} from 'react';
import Link from 'next/link';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {AlertBanner, SurfaceCard} from '@/components/ui/common';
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
      <SurfaceCard padding="lg">
        {done ? (
          <div className="flex flex-col gap-4">
            <h1 className="text-title-2-semibold text-text-primary">{f.doneHeading}</h1>
            <AlertBanner tone="info" title={f.doneTitle} description={f.doneText} />
            <Link href="/login" className="text-body-medium text-accent-600 hover:underline">
              {f.back}
            </Link>
          </div>
        ) : (
          <form
            className="flex flex-col gap-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!email) return setError(f.missing);
              setIsLoading(true);
              setError(null);
              const res = await authClient.requestPasswordReset({email, redirectTo: '/reset-password'});
              setIsLoading(false);
              if (res.error && res.error.status === 429) setError(f.tooMany);
              else setDone(true);
            }}
          >
            <div className="flex flex-col gap-1">
              <h1 className="text-title-2-semibold text-text-primary">{f.heading}</h1>
              <p className="text-body-2-regular text-text-secondary">{f.intro}</p>
            </div>
            {error ? <AlertBanner tone="danger" title={error} /> : null}
            <Input label={f.email} type="email" value={email} onChange={setEmail} isRequired autoComplete="email" />
            <Button type="submit" variant="primary" disabled={isLoading}>
              {isLoading ? f.submitting : f.submit}
            </Button>
            <Link href="/login" className="text-body-2-medium text-accent-600 hover:underline">
              {f.back}
            </Link>
          </form>
        )}
      </SurfaceCard>
    </AuthFrame>
  );
}
