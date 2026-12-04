'use client';

import {useCallback, useEffect, useState} from 'react';
import {useRouter} from 'next/navigation';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Button} from '@astryxdesign/core/Button';
import {Banner} from '@astryxdesign/core/Banner';
import {List, ListItem} from '@astryxdesign/core/List';
import {Badge} from '@astryxdesign/core/Badge';
import {Spinner} from '@astryxdesign/core/Spinner';
import {useToast} from '@astryxdesign/core/Toast';
import {authClient} from '@/lib/auth-client';
import {updateMyProfile, recordPasswordChanged} from '@/server/actions/account';
import {markGuideSeen} from '@/server/actions/guide';
import {openGuide} from '@/components/guide/guide-events';
import {formatDateTime} from '@/lib/format';

export function ProfileForm({initial}: {initial: {name: string; designation: string | null; phone: string | null}}) {
  const router = useRouter();
  const showToast = useToast();
  const [name, setName] = useState(initial.name);
  const [designation, setDesignation] = useState(initial.designation ?? '');
  const [phone, setPhone] = useState(initial.phone ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  return (
    <Card>
      <form
        onSubmit={(e) => {
          e.preventDefault();
        }}>
        <VStack gap={3}>
          <Heading level={2}>Profile</Heading>
          <TextInput label="Full name" value={name} onChange={setName} isRequired status={errors.name ? {type: 'error', message: errors.name} : undefined} />
          <TextInput label="Designation" value={designation} onChange={setDesignation} isOptional />
          <TextInput label="Phone" type="tel" value={phone} onChange={setPhone} isOptional status={errors.phone ? {type: 'error', message: errors.phone} : undefined} />
          <HStack>
            <Button
              type="submit"
              variant="primary"
              label="Save profile"
              clickAction={async () => {
                const res = await updateMyProfile({name, designation, phone});
                if (res.ok) {
                  setErrors({});
                  showToast({body: 'Profile saved.'});
                  router.refresh();
                } else {
                  setErrors(('fieldErrors' in res && res.fieldErrors) || {});
                  showToast({body: res.error, type: 'error'});
                }
              }}
            />
          </HStack>
        </VStack>
      </form>
    </Card>
  );
}

export function PasswordForm() {
  const showToast = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);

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
    const res = await authClient.changePassword({currentPassword: current, newPassword: next, revokeOtherSessions: true});
    if (res.error) {
      setError(res.error.status === 400 || res.error.status === 401 ? 'The current password is incorrect.' : 'The password could not be changed. Try again.');
      return;
    }
    await recordPasswordChanged();
    setCurrent('');
    setNext('');
    setConfirm('');
    showToast({body: 'Password changed. You were signed out on your other devices.'});
  };

  return (
    <Card>
      <form onSubmit={(e) => e.preventDefault()}>
        <VStack gap={3}>
          <Heading level={2}>Change password</Heading>
          <Text type="supporting">Changing your password signs you out of all other devices.</Text>
          {error ? <Banner status="error" title={error} /> : null}
          <TextInput label="Current password" type="password" value={current} onChange={setCurrent} autoComplete="current-password" isRequired />
          <TextInput label="New password" type="password" value={next} onChange={setNext} autoComplete="new-password" description="At least 10 characters, with letters and numbers." isRequired />
          <TextInput label="Confirm new password" type="password" value={confirm} onChange={setConfirm} autoComplete="new-password" isRequired />
          <HStack>
            <Button type="submit" variant="primary" label="Change password" clickAction={submit} />
          </HStack>
        </VStack>
      </form>
    </Card>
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
  const showToast = useToast();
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
    <Card>
      <VStack gap={3}>
        <Heading level={2}>Signed-in devices</Heading>
        <Text type="supporting">Sessions expire after 8 hours. Sign out any device you do not recognise.</Text>
        {error ? <Banner status="error" title={error} /> : null}
        {sessions === null && !error ? (
          <HStack gap={2} vAlign="center">
            <Spinner size="sm" />
            <Text type="supporting">Loading sessions…</Text>
          </HStack>
        ) : null}
        {sessions ? (
          <List hasDividers>
            {sessions.map((s) => {
              const isCurrent = s.token === currentToken;
              return (
                <ListItem
                  key={s.id}
                  label={describeAgent(s.userAgent)}
                  description={`Signed in ${formatDateTime(s.createdAt)} · expires ${formatDateTime(s.expiresAt)}`}
                  endContent={
                    isCurrent ? (
                      <Badge variant="success" label="This device" />
                    ) : (
                      <Button
                        size="sm"
                        label="Sign out"
                        clickAction={async () => {
                          const res = await authClient.revokeSession({token: s.token});
                          if (res.error) showToast({body: 'That session could not be signed out.', type: 'error'});
                          else {
                            showToast({body: 'Device signed out.'});
                            await load();
                          }
                        }}
                      />
                    )
                  }
                />
              );
            })}
          </List>
        ) : null}
      </VStack>
    </Card>
  );
}

export function GuideCard() {
  const showToast = useToast();
  return (
    <Card variant="muted">
      <VStack gap={2}>
        <Heading level={2}>Guide & help</Heading>
        <Text type="supporting">Replay the guided tour for your role, or show it again automatically next time you sign in.</Text>
        <HStack gap={2} wrap="wrap">
          <Button label="Open the guide" variant="primary" onClick={() => openGuide()} />
          <Button
            label="Show the guide at next sign-in"
            clickAction={async () => {
              const res = await markGuideSeen(false);
              showToast(res.ok ? {body: 'The guide will open next time you sign in.'} : {body: res.error, type: 'error'});
            }}
          />
          <Button label="Read the full portal guide" variant="ghost" href="/guide" />
        </HStack>
      </VStack>
    </Card>
  );
}
