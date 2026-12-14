'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {RiKey2Line, RiShieldCheckLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {InputOtp} from '@/components/base/input-otp/input-otp';
import {AlertBanner, SurfaceCard} from '@/components/ui/common';
import {beginMfaEnrollmentAction, confirmMfaEnrollmentAction, verifyMfaChallengeAction} from '@/server/actions/mfa';

export function MfaClient({
  mode,
  email,
  roleLabel,
  nextPath,
}: {
  mode: 'verify' | 'setup';
  email: string;
  roleLabel: string;
  nextPath: string;
}) {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [secret, setSecret] = useState<string | null>(null);
  const [otpauthUri, setOtpauthUri] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const safeNext = nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/workspace';

  async function startSetup() {
    setBusy(true);
    setError(null);
    const res = await beginMfaEnrollmentAction();
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSecret(res.data.secret);
    setOtpauthUri(res.data.otpauthUri);
    setStatus('Add this key in your authenticator app (Google Authenticator / Microsoft Authenticator), then enter the 6-digit code below.');
  }

  async function submitCode(entered?: string) {
    const token = (entered ?? code).trim();
    if (!/^\d{6}$/.test(token)) {
      setError('Enter the 6-digit verification code.');
      return;
    }
    setBusy(true);
    setError(null);
    const res = mode === 'setup'
      ? await confirmMfaEnrollmentAction({code: token})
      : await verifyMfaChallengeAction({code: token});
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.push(safeNext);
    router.refresh();
  }

  return (
    <SurfaceCard padding="lg" className="mx-auto w-full max-w-lg">
      <div className="flex flex-col gap-5">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-background-secondary-default text-foreground-icon-primary">
            <RiShieldCheckLine className="size-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="text-title-2-semibold text-text-primary">
              {mode === 'setup' ? 'Set up Multi-Factor Authentication' : 'Verify Multi-Factor Authentication'}
            </h1>
            <p className="text-body-2-regular text-text-secondary">
              {roleLabel} · <span className="font-mono text-text-primary">{email}</span>
            </p>
          </div>
        </div>

        {error ? <AlertBanner tone="danger" title={error} /> : null}
        {status ? <AlertBanner tone="info" title={status} /> : null}

        {mode === 'setup' && !secret ? (
          <div className="flex flex-col gap-3 rounded-2xl border border-border-button-default bg-background-secondary-default p-4">
            <p className="text-body-2-regular text-text-secondary">
              Authority accounts require TOTP Multi-Factor Authentication before accessing district sanctions and financial records.
            </p>
            <Button type="button" variant="primary" leadingIcon={RiKey2Line} disabled={busy} onClick={startSetup}>
              {busy ? 'Generating key…' : 'Generate authenticator key'}
            </Button>
          </div>
        ) : null}

        {mode === 'setup' && secret ? (
          <div className="flex flex-col gap-2 rounded-2xl border border-border-button-default bg-background-secondary-default p-4">
            <div className="text-caption-1-semibold uppercase tracking-wide text-text-tertiary">Authenticator secret key</div>
            <code className="break-all rounded-lg bg-background-primary-default px-3 py-2 font-mono text-body-2-medium text-text-primary" dir="ltr">
              {secret}
            </code>
            {otpauthUri ? (
              <p className="break-all text-caption-1-regular text-text-tertiary" dir="ltr">
                URI: {otpauthUri}
              </p>
            ) : null}
          </div>
        ) : null}

        {(mode === 'verify' || Boolean(secret)) ? (
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              void submitCode();
            }}
          >
            <div className="flex flex-col gap-2">
              <span className="text-body-2-medium text-text-primary">6-digit authenticator code</span>
              <InputOtp
                value={code}
                onChange={setCode}
                onComplete={(val) => void submitCode(val)}
                groupEvery={3}
                aria-label="6-digit authenticator verification code"
              />
            </div>
            <Button type="submit" variant="primary" disabled={busy || code.length !== 6} className="w-full justify-center">
              {busy ? 'Verifying…' : mode === 'setup' ? 'Verify & activate MFA' : 'Verify & continue'}
            </Button>
          </form>
        ) : null}
      </div>
    </SurfaceCard>
  );
}
