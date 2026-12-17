'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {RiKey2Line, RiShieldCheckLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {InputOtp} from '@/components/base/input-otp/input-otp';
import {TotpQrPanel} from '@/components/mfa/totp-qr-panel';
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
  const [otpauthUri, setOtpauthUri] = useState<string | null>(null);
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
    setOtpauthUri(res.data.otpauthUri);
    setCode('');
    setMsg({tone: 'info', text: 'Scan the QR code (or copy the key) in your authenticator app and confirm with a 6-digit code.'});
  }

  async function confirmEnrollment(entered?: string) {
    const token = (entered ?? code).trim();
    if (!/^\d{6}$/.test(token)) {
      setMsg({tone: 'danger', text: 'Enter the 6-digit authenticator code.'});
      return;
    }
    setBusy(true);
    setMsg(null);
    const res = await confirmMfaEnrollmentAction({code: token});
    setBusy(false);
    if (!res.ok) {
      setMsg({tone: 'danger', text: res.error});
      return;
    }
    setSecret(null);
    setOtpauthUri(null);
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
            ? 'Authority accounts (DC Sir, CSR Nodal Officer, IT Administrator) require TOTP authenticator verification.'
            : 'Protect your account with a 6-digit authenticator app code on sign-in.'}
        </p>

        {msg ? <AlertBanner tone={msg.tone} title={msg.text} /> : null}

        {!enabled && !secret ? (
          <div>
            <Button type="button" variant="secondary" leadingIcon={RiKey2Line} disabled={busy} onClick={() => void startEnrollment()}>
              {busy ? 'Generating QR…' : 'Set up authenticator MFA (QR code)'}
            </Button>
          </div>
        ) : null}

        {!enabled && secret && otpauthUri ? (
          <div className="flex flex-col gap-4">
            <TotpQrPanel
              secret={secret}
              otpauthUri={otpauthUri}
              busy={busy}
              onRegenerate={() => void startEnrollment()}
            />
            <div className="flex flex-col gap-3 border border-border-button-default bg-background-primary-default p-4">
              <span className="text-body-2-medium text-text-primary">Step 2 — Enter 6-digit confirmation code</span>
              <InputOtp
                value={code}
                onChange={setCode}
                onComplete={(val) => void confirmEnrollment(val)}
                groupEvery={3}
                aria-label="Confirm MFA code"
              />
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="primary" disabled={busy || code.length !== 6} onClick={() => void confirmEnrollment()}>
                  Verify & enable MFA
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setSecret(null);
                    setOtpauthUri(null);
                    setCode('');
                  }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        ) : null}

        {enabled && !enforcedInProduction ? (
          <div className="flex flex-col gap-3 border border-border-button-default bg-background-secondary-default p-4">
            <p className="text-caption-1-regular text-text-secondary">Enter a valid 6-digit authenticator code if you need to disable or rotate MFA.</p>
            <InputOtp value={code} onChange={setCode} groupEvery={3} aria-label="Disable MFA code" />
            <div>
              <Button type="button" variant="secondary" disabled={busy || code.length !== 6} onClick={() => void handleDisable()}>
                Disable MFA
              </Button>
            </div>
          </div>
        ) : null}

        {enabled && enforcedInProduction ? (
          <p className="text-caption-1-regular text-text-tertiary">
            MFA is enforced for authority logins. If you switch devices, ask the IT Administrator to reset MFA from Users and scan a fresh QR code on next sign-in.
          </p>
        ) : null}
      </div>
    </SurfaceCard>
  );
}
