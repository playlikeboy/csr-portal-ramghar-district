'use client';

import {useState} from 'react';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {toast} from '@/components/base/toast/toast';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {AlertBanner, SurfaceCard} from '@/components/ui/common';
import {authClient} from '@/lib/auth-client';
import {changeMyEmailAction, recordPasswordChanged} from '@/server/actions/account';

/** Changes the email used to sign in. */
export function EmailForm() {
  const {run, isPending, error, fieldError} = useActionRunner();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const submit = () =>
    run(() => changeMyEmailAction({email, password}), {
      onSuccess: () => {
        setEmail('');
        setPassword('');
      },
    });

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
          <h2 className="text-title-3-semibold text-text-primary">Change email</h2>
          <p className="text-body-2-regular text-text-secondary">You sign in with the new email from the next time.</p>
        </div>
        {error ? <AlertBanner tone="danger" title={error} /> : null}
        <Input label="New email" type="email" value={email} onChange={setEmail} autoComplete="email" isRequired isInvalid={Boolean(fieldError('email'))} errorMessage={fieldError('email')} />
        <Input label="Current password" type="password" value={password} onChange={setPassword} autoComplete="current-password" isRequired isInvalid={Boolean(fieldError('password'))} errorMessage={fieldError('password')} />
        <div>
          <Button type="submit" variant="primary" size="small" disabled={isPending}>
            {isPending ? 'Changing…' : 'Change email'}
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
