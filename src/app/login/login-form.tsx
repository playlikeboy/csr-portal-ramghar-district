'use client';

import {useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {RiCheckLine, RiLoginBoxLine, RiShieldKeyholeLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {AlertBanner, SurfaceCard, ToneChip} from '@/components/ui/common';
import {authClient} from '@/lib/auth-client';
import {useT} from '@/lib/i18n/client';
import {cx} from '@/utils/cx';

export interface DemoCredentialPreset {
  id: string;
  label: string;
  roleTag: string;
  email: string;
  summary: string;
  highlight?: boolean;
}

export function LoginForm({
  next,
  resetDone = false,
  demoPresets = [],
  demoPassword,
  initialPresetId,
}: {
  next?: string;
  resetDone?: boolean;
  demoPresets?: DemoCredentialPreset[];
  demoPassword?: string;
  initialPresetId?: string;
}) {
  const initialPreset = initialPresetId && demoPassword
    ? demoPresets.find((p) => p.id === initialPresetId || (initialPresetId === 'authority' && p.id === 'dc')) ?? null
    : null;
  const router = useRouter();
  const f = useT().auth.loginForm;
  const [email, setEmail] = useState(initialPreset?.email ?? '');
  const [password, setPassword] = useState(initialPreset && demoPassword ? demoPassword : '');
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(initialPreset?.id ?? null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const performSignIn = async (targetEmail: string, targetPassword: string) => {
    if (!targetEmail || !targetPassword) {
      setError(f.missing);
      return;
    }
    setIsLoading(true);
    setError(null);
    const res = await authClient.signIn.email({email: targetEmail, password: targetPassword});
    if (res.error) {
      setIsLoading(false);
      setError(res.error.status === 429 ? f.tooMany : f.wrong);
      return;
    }
    router.push(next && next.startsWith('/') && !next.startsWith('//') ? next : '/workspace');
    router.refresh();
  };

  const fillCredentials = (preset: DemoCredentialPreset, autoSignIn = false) => {
    if (!demoPassword) return;
    setError(null);
    setSelectedPresetId(preset.id);
    setEmail(preset.email);
    setPassword(demoPassword);
    if (autoSignIn) {
      void performSignIn(preset.email, demoPassword);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <SurfaceCard padding="lg">
        <form
          className="flex flex-col gap-4"
          onSubmit={(ev) => {
            ev.preventDefault();
            void performSignIn(email, password);
          }}
        >
          <div className="flex flex-col gap-1">
            <h2 className="text-title-2-semibold text-text-primary">{f.heading}</h2>
            <p className="text-body-2-regular text-text-secondary">{f.subheading}</p>
          </div>
          {resetDone && !error ? (
            <AlertBanner tone="success" title="Password updated. Sign in with your new password." />
          ) : null}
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
            <Link href="/contact" className="text-text-secondary hover:text-text-primary hover:underline">
              Contact CSR Cell
            </Link>
          </div>
        </form>
      </SurfaceCard>

      {demoPresets.length > 0 && demoPassword ? (
        <SurfaceCard tone="muted" padding="md">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <RiShieldKeyholeLine className="size-4 text-foreground-icon-primary" aria-hidden="true" />
                <span className="text-body-2-semibold text-text-primary">Quick Demo Sign-In &amp; Credential Fill</span>
              </div>
              <ToneChip tone="info" label="1-Click Fill" />
            </div>
            <p className="text-caption-1-regular text-text-secondary">
              Click any role below to fill its demo email and password into the form, or press Sign in directly.
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {demoPresets.map((preset) => {
                const active = selectedPresetId === preset.id;
                return (
                  <div
                    key={preset.id}
                    className={cx(
                      'flex flex-col justify-between gap-2 border p-3 transition-colors',
                      preset.highlight
                        ? 'border-accent-500/60 bg-background-primary-default sm:col-span-2'
                        : 'border-border-button-default bg-background-primary-default',
                      active && 'ring-2 ring-border-focus-ring',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => fillCredentials(preset, false)}
                        className="flex min-w-0 flex-1 flex-col gap-0.5 text-start outline-none"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-body-2-semibold text-text-primary">{preset.label}</span>
                          <ToneChip tone={preset.highlight ? 'accent' : 'neutral'} label={preset.roleTag} />
                        </div>
                        <span className="truncate font-mono text-caption-1-regular text-text-tertiary" dir="ltr">
                          {preset.email}
                        </span>
                        <span className="line-clamp-2 text-caption-1-regular text-text-secondary">{preset.summary}</span>
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Button
                        type="button"
                        size="small"
                        variant={active ? 'primary' : 'secondary'}
                        leadingIcon={active ? RiCheckLine : undefined}
                        disabled={isLoading}
                        onClick={() => fillCredentials(preset, false)}
                      >
                        {active ? 'Filled' : 'Fill credentials'}
                      </Button>
                      <Button
                        type="button"
                        size="small"
                        variant={preset.highlight ? 'primary' : 'ghost'}
                        leadingIcon={RiLoginBoxLine}
                        disabled={isLoading}
                        onClick={() => fillCredentials(preset, true)}
                      >
                        Fill &amp; sign in
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </SurfaceCard>
      ) : null}
    </div>
  );
}
