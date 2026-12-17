'use client';

import {useEffect, useState} from 'react';
import QRCode from 'qrcode';
import {RiCheckLine, RiFileCopyLine, RiQrCodeLine, RiRefreshLine, RiSmartphoneLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';

export function TotpQrPanel({
  secret,
  otpauthUri,
  busy = false,
  onRegenerate,
}: {
  secret: string;
  otpauthUri: string;
  busy?: boolean;
  onRegenerate?: () => void;
}) {
  const [qrState, setQrState] = useState<{uri: string; url: string | null; failed: boolean}>({
    uri: '',
    url: null,
    failed: false,
  });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(otpauthUri, {
      width: 220,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {dark: '#0f172a', light: '#ffffff'},
    })
      .then((url) => {
        if (!cancelled) setQrState({uri: otpauthUri, url, failed: false});
      })
      .catch(() => {
        if (!cancelled) setQrState({uri: otpauthUri, url: null, failed: true});
      });
    return () => {
      cancelled = true;
    };
  }, [otpauthUri]);

  const activeQrUrl = qrState.uri === otpauthUri ? qrState.url : null;
  const activeQrFailed = qrState.uri === otpauthUri && qrState.failed;

  async function copySecret() {
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 border border-border-button-default bg-background-secondary-default p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-body-2-medium text-text-primary">
          <RiQrCodeLine className="size-4.5 text-accent-600" aria-hidden="true" />
          <span>Step 1 — Scan QR code with your authenticator app</span>
        </div>
        {onRegenerate ? (
          <Button type="button" variant="ghost" size="xs" leadingIcon={RiRefreshLine} disabled={busy} onClick={onRegenerate}>
            New QR
          </Button>
        ) : null}
      </div>

      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
        <div className="flex size-[204px] shrink-0 items-center justify-center border border-border-button-default bg-background-primary-default p-2">
          {activeQrUrl && !activeQrFailed ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={activeQrUrl}
              alt="Authenticator setup QR code"
              width={188}
              height={188}
              className="block size-[188px] object-contain"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 px-3 text-center text-caption-1-regular text-text-tertiary">
              <RiQrCodeLine className="size-8" aria-hidden="true" />
              <span>{activeQrFailed ? 'Use manual key on the right' : 'Rendering QR code…'}</span>
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <p className="text-caption-1-regular text-text-secondary">
            Open <strong className="font-medium text-text-primary">Google Authenticator</strong>,{' '}
            <strong className="font-medium text-text-primary">Microsoft Authenticator</strong>, or your device passkey app, tap{' '}
            <strong className="font-medium text-text-primary">+ Add account → Scan QR code</strong>, then enter the 6-digit code below.
          </p>

          <div className="flex flex-col gap-1.5">
            <span className="text-caption-1-semibold uppercase tracking-wide text-text-tertiary">
              Can’t scan? Enter setup key manually
            </span>
            <div className="flex items-stretch gap-2">
              <code
                className="min-w-0 flex-1 break-all border border-separator-border bg-background-primary-default px-3 py-2 font-mono text-caption-1-semibold text-text-primary select-all"
                dir="ltr"
              >
                {secret}
              </code>
              <Button
                type="button"
                variant="secondary"
                size="small"
                leadingIcon={copied ? RiCheckLine : RiFileCopyLine}
                onClick={() => void copySecret()}
              >
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={otpauthUri}
              className="inline-flex h-8 items-center gap-1.5 border border-border-button-default bg-background-primary-default px-3 text-caption-1-semibold text-text-primary transition-colors hover:bg-background-primary-hover"
            >
              <RiSmartphoneLine className="size-4 text-accent-600" aria-hidden="true" />
              <span>Open Authenticator App</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
