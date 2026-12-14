'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {RiKey2Line, RiShieldCheckLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {InputOtp} from '@/components/base/input-otp/input-otp';
import {AlertBanner, SurfaceCard, ToneChip} from '@/components/ui/common';
import {beginMfaEnrollmentAction, confirmMfaEnrollmentAction, disableMfaAction} from '@/server/actions/mfa';

export function MfaCard({
  enabled,
  required,
  enforcedInProduction,
}: {
  enabled: boolean;
  required: boolean;
  enforcedInProduction: boolean;
}) {
  const router = useRouter();
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{tone: 'info' | 'danger' | 'success'; text: string} | null>(null);

  async function startEnrollment() {
    setBusy(true);
    setMsg(null);
    const res = await beginMfaEnrollmentAction();
    setBusy(false);
    if (!res.ok) {
      setMsg({tone: 'danger', text: res.error});
      return;
    }
    setSecret(res.data.secret);
    setCode('');
    setMsg({tone: 'info', text: 'Enter the secret key into your authenticator app and verify with a 6-digit code.'});
  }

  async function confirmEnrollment() {
    setBusy(true);
    setMsg(null);
    const res = await confirmMfaEnrollmentAction({code});
    setBusy(false);
    if (!res.ok) {
      setMsg({tone: 'danger', text: res.error});
      return;
    }
    setSecret(null);
    setCode('');
    setMsg({tone: 'success', text: res.message ?? 'MFA activated.'});
    router.refresh();
  }

  async function handleDisable() {
    setBusy(true);
    setMsg(null);
    const res = await disableMfaAction({code});
    setBusy(false);
    if (!res.ok) {
      setMsg({tone: 'danger', text: res.error});
      return;
    }
    setCode('');
    setMsg({tone: 'info', text: res.message ?? 'MFA disabled.'});
    router.refresh();
  }

  return (
    <SurfaceCard>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <RiShieldCheckLine className="size-5 text-foreground-icon-primary" aria-hidden="true" />
            <h2 className="text-title-3-semibold text-text-primary">Multi-Factor Authentication (MFA)</h2>
          </div>
          <ToneChip tone={enabled ? 'success' : required ? 'warning' : 'neutral'} label={enabled ? 'MFA Active' : required ? 'Authority Recommended' : 'Optional'} />
        </div>

        <p className="text-body-2-regular text-text-secondary">
          {required
            ? 'Authority accounts (DC Sir, CSR Nodal Officer, System Admin) support TOTP authenticator verification (mandatory in live production).'
            : 'Protect your account with a 6-digit authenticator app code on sign-in.'}
        </p>

        {msg ? <AlertBanner tone={msg.tone} title={msg.text} /> : null}

        {!enabled && !secret ? (
          <div>
            <Button type="button" variant="secondary" leadingIcon={RiKey2Line} disabled={busy} onClick={startEnrollment}>
              {busy ? 'Preparing…' : 'Set up authenticator MFA'}
            </Button>
          </div>
        ) : null}

        {!enabled && secret ? (
          <div className="flex flex-col gap-3 rounded-2xl border border-border-button-default bg-background-secondary-default p-4">
            <div className="text-caption-1-semibold text-text-tertiary">Secret key (manual entry)</div>
            <code className="break-all rounded-lg bg-background-primary-default px-3 py-2 font-mono text-body-2-medium text-text-primary" dir="ltr">
              {secret}
            </code>
            <InputOtp value={code} onChange={setCode} groupEvery={3} aria-label="Confirm MFA code" />
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="primary" disabled={busy || code.length !== 6} onClick={confirmEnrollment}>
                Verify & enable MFA
              </Button>
              <Button type="button" variant="ghost" onClick={() => setSecret(null)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : null}

        {enabled && !enforcedInProduction ? (
          <div className="flex flex-col gap-3 rounded-2xl border border-border-button-default bg-background-secondary-default p-4">
            <p className="text-caption-1-regular text-text-secondary">Enter a valid 6-digit authenticator code if you need to disable or rotate MFA.</p>
            <InputOtp value={code} onChange={setCode} groupEvery={3} aria-label="Disable MFA code" />
            <div>
              <Button type="button" variant="secondary" disabled={busy || code.length !== 6} onClick={handleDisable}>
                Disable MFA
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </SurfaceCard>
  );
}
