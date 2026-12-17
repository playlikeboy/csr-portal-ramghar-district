'use client';

import {useCallback, useEffect, useRef, useState} from 'react';
import {useRouter} from 'next/navigation';
import {RiKey2Line, RiLogoutBoxRLine, RiShieldCheckLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {InputOtp} from '@/components/base/input-otp/input-otp';
import {TotpQrPanel} from '@/components/mfa/totp-qr-panel';
import {AlertBanner, SurfaceCard} from '@/components/ui/common';
import {authClient} from '@/lib/auth-client';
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
  const [busy, setBusy] = useState(false);
  const [initializing, setInitializing] = useState(mode === 'setup');
  const autoStartedRef = useRef(false);

  const safeNext = nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/workspace';

  const startSetup = useCallback(async () => {
    setBusy(true);
    setInitializing(true);
    setError(null);
    const res = await beginMfaEnrollmentAction();
    setBusy(false);
    setInitializing(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSecret(res.data.secret);
    setOtpauthUri(res.data.otpauthUri);
    setCode('');
  }, []);

  useEffect(() => {
    if (mode !== 'setup' || autoStartedRef.current) return;
    autoStartedRef.current = true;
    void startSetup();
  }, [mode, startSetup]);

  async function submitCode(entered?: string) {
    const token = (entered ?? code).trim();
    if (!/^\d{6}$/.test(token)) {
      setError('Enter the 6-digit verification code from your authenticator app.');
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

  async function switchAccount() {
    setBusy(true);
    await authClient.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <SurfaceCard padding="lg" className="mx-auto w-full max-w-xl rounded-none">
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center border border-border-button-default bg-background-secondary-default text-accent-600">
              <RiShieldCheckLine className="size-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <h1 className="text-title-2-semibold text-text-primary">
                {mode === 'setup' ? 'Set up Multi-Factor Authentication' : 'Verify Multi-Factor Authentication'}
              </h1>
              <p className="text-body-2-regular text-text-secondary">
                {roleLabel} · <span className="font-mono text-text-primary" dir="ltr">{email}</span>
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="xs"
            leadingIcon={RiLogoutBoxRLine}
            disabled={busy}
            onClick={() => void switchAccount()}
          >
            Switch account
          </Button>
        </div>

        {error ? <AlertBanner tone="danger" title={error} /> : null}

        {mode === 'setup' && initializing && !secret ? (
          <div className="flex flex-col gap-2 border border-border-button-default bg-background-secondary-default p-4 text-body-2-regular text-text-secondary">
            <span>Preparing your scannable authenticator QR code…</span>
          </div>
        ) : null}

        {mode === 'setup' && !initializing && !secret ? (
          <div className="flex flex-col gap-3 border border-border-button-default bg-background-secondary-default p-4">
            <p className="text-body-2-regular text-text-secondary">
              Authority accounts require TOTP Multi-Factor Authentication before opening district financial and sanction records.
            </p>
            <Button type="button" variant="primary" leadingIcon={RiKey2Line} disabled={busy} onClick={() => void startSetup()}>
              {busy ? 'Generating QR…' : 'Generate authenticator QR'}
            </Button>
          </div>
        ) : null}

        {mode === 'setup' && secret && otpauthUri ? (
          <TotpQrPanel
            secret={secret}
            otpauthUri={otpauthUri}
            busy={busy}
            onRegenerate={() => void startSetup()}
          />
        ) : null}

        {(mode === 'verify' || Boolean(secret)) ? (
          <form
            className="flex flex-col gap-4 border border-border-button-default bg-background-primary-default p-4"
            onSubmit={(e) => {
              e.preventDefault();
              void submitCode();
            }}
          >
            <div className="flex flex-col gap-2">
              <span className="text-body-2-medium text-text-primary">
                {mode === 'setup'
                  ? 'Step 2 — Enter the 6-digit code shown in your app'
                  : 'Enter the current 6-digit code from your authenticator app'}
              </span>
              <p className="text-caption-1-regular text-text-tertiary">
                Tip: You can paste all 6 digits directly into the first box. If you lost your authenticator phone, ask the IT Administrator to reset MFA in Users.
              </p>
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
