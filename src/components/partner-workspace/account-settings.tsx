'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Switch} from '@/components/base/switch/switch';
import {toast} from '@/components/base/toast/toast';
import {AlertBanner, SurfaceCard, ToneChip} from '@/components/ui/common';
import {authClient} from '@/lib/auth-client';
import {setAuthorizedContactAction} from '@/server/actions/partner';

export interface MemberRow {
  id: string;
  name: string;
  email: string;
  designation: string | null;
  memberRole: string;
  isAuthorizedContact: boolean;
  isActive: boolean;
  lastLogin: string;
}

export function MembersPanel({members, canManage}: {members: MemberRow[]; canManage: boolean}) {
  const router = useRouter();
  return (
    <SurfaceCard
      title="Organization members"
      subtitle="Authorized contacts can be named on expressions of interest and receive district correspondence. New members are added by the District CSR Cell on request."
    >
      <div className="flex flex-col divide-y divide-separator-border">
        {members.map((m) => (
          <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-body-medium text-text-primary">
                {m.name}
                {m.designation ? ` · ${m.designation}` : ''}
              </span>
              <span className="text-caption-1-regular text-text-secondary">
                {m.email} · last sign-in {m.lastLogin}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {m.memberRole === 'ADMIN' ? <ToneChip tone="cyan" label="Org admin" /> : null}
              {!m.isActive ? <ToneChip tone="neutral" label="Inactive" /> : null}
              <Switch
                size="sm"
                isSelected={m.isAuthorizedContact}
                isDisabled={!canManage}
                onChange={async (checked) => {
                  const res = await setAuthorizedContactAction({memberId: m.id, isAuthorizedContact: checked});
                  if (!res.ok) toast.error(res.error);
                  else toast.success(res.message ?? 'Updated');
                  router.refresh();
                }}
              >
                Authorized contact
              </Switch>
            </div>
          </div>
        ))}
      </div>
    </SurfaceCard>
  );
}

export function PasswordForm() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const submit = async () => {
    setError(null);
    if (next.length < 10 || !/[A-Za-z]/.test(next) || !/[0-9]/.test(next)) {
      return setError('Use at least 10 characters with letters and numbers.');
    }
    if (next !== confirm) return setError('The new passwords do not match.');
    setIsSaving(true);
    const res = await authClient.changePassword({currentPassword: current, newPassword: next, revokeOtherSessions: true});
    setIsSaving(false);
    if (res.error) {
      return setError(res.error.status === 400 || res.error.status === 401 ? 'Your current password is incorrect.' : 'Could not change the password. Try again.');
    }
    setCurrent('');
    setNext('');
    setConfirm('');
    toast.success('Password changed. Other sessions were signed out.');
  };

  return (
    <SurfaceCard title="Change password">
      <div className="flex max-w-sm flex-col gap-3">
        {error ? <AlertBanner tone="danger" title={error} /> : null}
        <Input label="Current password" type="password" value={current} onChange={setCurrent} autoComplete="current-password" isRequired />
        <Input
          label="New password"
          type="password"
          hint="At least 10 characters, letters and numbers."
          value={next}
          onChange={setNext}
          autoComplete="new-password"
          isRequired
        />
        <Input label="Confirm new password" type="password" value={confirm} onChange={setConfirm} autoComplete="new-password" isRequired />
        <div>
          <Button variant="primary" isLoading={isSaving} onClick={() => void submit()}>
            Change password
          </Button>
        </div>
      </div>
    </SurfaceCard>
  );
}
