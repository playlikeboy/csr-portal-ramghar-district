'use client';

import {useCallback, useEffect, useState} from 'react';
import {useRouter} from 'next/navigation';
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {Chip} from '@/components/base/badges/chip';
import {Input} from '@/components/base/input/input';
import {Spinner} from '@/components/base/spinner/spinner';
import {toast} from '@/components/base/toast/toast';
import {AlertBanner, SurfaceCard} from '@/components/ui/common';
import {authClient} from '@/lib/auth-client';
import {updateMyProfile, recordPasswordChanged} from '@/server/actions/account';
import {markGuideSeen} from '@/server/actions/guide';
import {openGuide} from '@/components/guide/guide-events';
import {formatDateTime} from '@/lib/format';

export function ProfileForm({initial}: {initial: {name: string; designation: string | null; phone: string | null}}) {
  const router = useRouter();
  const [name, setName] = useState(initial.name);
  const [designation, setDesignation] = useState(initial.designation ?? '');
  const [phone, setPhone] = useState(initial.phone ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  return (
    <SurfaceCard>
      <form
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const res = await updateMyProfile({name, designation, phone});
          setBusy(false);
          if (res.ok) {
            setErrors({});
            toast.success('Profile saved.');
            router.refresh();
          } else {
            setErrors(('fieldErrors' in res && res.fieldErrors) || {});
            toast.error(res.error);
          }
        }}
      >
        <h2 className="text-title-3-semibold text-text-primary">Profile</h2>
        <Input label="Full name" value={name} onChange={setName} isRequired isInvalid={Boolean(errors.name)} errorMessage={errors.name} />
        <Input label="Designation" value={designation} onChange={setDesignation} />
        <Input label="Phone" type="tel" value={phone} onChange={setPhone} isInvalid={Boolean(errors.phone)} errorMessage={errors.phone} />
        <div>
          <Button type="submit" variant="primary" size="small" disabled={busy}>
            {busy ? 'Saving…' : 'Save profile'}
          </Button>
        </div>
      </form>
    </SurfaceCard>
  );
}

export function PasswordForm() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError(null);
    if (next.length < 10 || !/[A-Za-z]/.test(next) || !/[0-9]/.test(next)) {
      setError('The new password must be at least 10 characters and contain letters and numbers.');
      return;
    }
    if (next !== confirm) {
      setError('The new passwords do not match.');
      return;
    }
    setBusy(true);
    const res = await authClient.changePassword({currentPassword: current, newPassword: next, revokeOtherSessions: true});
    setBusy(false);
    if (res.error) {
      setError(res.error.status === 400 || res.error.status === 401 ? 'The current password is incorrect.' : 'The password could not be changed. Try again.');
      return;
    }
    await recordPasswordChanged();
    setCurrent('');
    setNext('');
    setConfirm('');
    toast.success('Password changed. You were signed out on your other devices.');
  };

  return (
    <SurfaceCard>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div>
          <h2 className="text-title-3-semibold text-text-primary">Change password</h2>
          <p className="text-body-2-regular text-text-secondary">Changing your password signs you out of all other devices.</p>
        </div>
        {error ? <AlertBanner tone="danger" title={error} /> : null}
        <Input label="Current password" type="password" value={current} onChange={setCurrent} autoComplete="current-password" isRequired />
        <Input label="New password" type="password" value={next} onChange={setNext} autoComplete="new-password" hint="At least 10 characters, with letters and numbers." isRequired />
        <Input label="Confirm new password" type="password" value={confirm} onChange={setConfirm} autoComplete="new-password" isRequired />
        <div>
          <Button type="submit" variant="primary" size="small" disabled={busy}>
            {busy ? 'Changing…' : 'Change password'}
          </Button>
        </div>
      </form>
    </SurfaceCard>
  );
}

type SessionRow = {id: string; token: string; createdAt: Date | string; expiresAt: Date | string; userAgent?: string | null; ipAddress?: string | null};

function describeAgent(ua?: string | null) {
  if (!ua) return 'Unknown device';
  const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  const os = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Unknown OS';
  return `${browser} on ${os}`;
}

export function SessionsCard({currentToken}: {currentToken: string | null}) {
  const [sessions, setSessions] = useState<SessionRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await authClient.listSessions();
    if (res.error) setError('Your sessions could not be loaded.');
    else setSessions((res.data ?? []) as SessionRow[]);
  }, []);

  useEffect(() => {
    let cancelled = false;
    authClient.listSessions().then((res) => {
      if (cancelled) return;
      if (res.error) setError('Your sessions could not be loaded.');
      else setSessions((res.data ?? []) as SessionRow[]);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <SurfaceCard>
      <div className="flex flex-col gap-3">
        <div>
          <h2 className="text-title-3-semibold text-text-primary">Signed-in devices</h2>
          <p className="text-body-2-regular text-text-secondary">Sessions expire after 8 hours. Sign out any device you do not recognise.</p>
        </div>
        {error ? <AlertBanner tone="danger" title={error} /> : null}
        {sessions === null && !error ? (
          <div className="flex items-center gap-2 text-body-2-regular text-text-secondary">
            <Spinner size="sm" />
            <span>Loading sessions…</span>
          </div>
        ) : null}
        {sessions ? (
          <ul className="divide-y divide-separator-border">
            {sessions.map((s) => {
              const isCurrent = s.token === currentToken;
              return (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <div className="text-body-medium text-text-primary">{describeAgent(s.userAgent)}</div>
                    <div className="text-caption-1-regular text-text-tertiary">
                      Signed in {formatDateTime(s.createdAt)} · expires {formatDateTime(s.expiresAt)}
                    </div>
                  </div>
                  {isCurrent ? (
                    <Chip variant="caption" color="lime">
                      This device
                    </Chip>
                  ) : (
                    <Button
                      size="small"
                      variant="secondary"
                      onClick={async () => {
                        const res = await authClient.revokeSession({token: s.token});
                        if (res.error) toast.error('That session could not be signed out.');
                        else {
                          toast.success('Device signed out.');
                          await load();
                        }
                      }}
                    >
                      Sign out
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </SurfaceCard>
  );
}

export function GuideCard() {
  return (
    <SurfaceCard tone="muted">
      <div className="flex flex-col gap-3">
        <div>
          <h2 className="text-title-3-semibold text-text-primary">Guide & help</h2>
          <p className="text-body-2-regular text-text-secondary">
            Replay the guided tour for your role, or show it again automatically next time you sign in.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" size="small" onClick={() => openGuide()}>
            Open the guide
          </Button>
          <Button
            variant="secondary"
            size="small"
            onClick={async () => {
              const res = await markGuideSeen(false);
              if (res.ok) toast.success('The guide will open next time you sign in.');
              else toast.error(res.error);
            }}
          >
            Show the guide at next sign-in
          </Button>
          <ButtonLink href="/guide" variant="ghost" size="small">
            Read the full portal guide
          </ButtonLink>
        </div>
      </div>
    </SurfaceCard>
  );
}
