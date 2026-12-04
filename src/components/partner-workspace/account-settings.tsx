'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Button} from '@astryxdesign/core/Button';
import {Banner} from '@astryxdesign/core/Banner';
import {Switch} from '@astryxdesign/core/Switch';
import {Badge} from '@astryxdesign/core/Badge';
import {List, ListItem} from '@astryxdesign/core/List';
import {useToast} from '@astryxdesign/core/Toast';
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
  const showToast = useToast();
  return (
    <Card>
      <VStack gap={3}>
        <Heading level={2}>Organization members</Heading>
        <Text type="supporting">
          Authorized contacts can be named on expressions of interest and receive district correspondence. New members are added by the District CSR Cell on request.
        </Text>
        <List hasDividers>
          {members.map((m) => (
            <ListItem
              key={m.id}
              label={`${m.name}${m.designation ? ` · ${m.designation}` : ''}`}
              description={`${m.email} · last sign-in ${m.lastLogin}`}
              endContent={
                <HStack gap={2} vAlign="center">
                  {m.memberRole === 'ADMIN' ? <Badge label="Org admin" variant="teal" /> : null}
                  {!m.isActive ? <Badge label="Inactive" variant="neutral" /> : null}
                  <Switch
                    label="Authorized contact"
                    size="sm"
                    value={m.isAuthorizedContact}
                    isDisabled={!canManage}
                    disabledMessage="Only your organization administrator can change this."
                    changeAction={async (checked) => {
                      const res = await setAuthorizedContactAction({memberId: m.id, isAuthorizedContact: checked});
                      if (!res.ok) showToast({body: res.error, type: 'error'});
                      else showToast({body: res.message ?? 'Updated'});
                      router.refresh();
                    }}
                  />
                </HStack>
              }
            />
          ))}
        </List>
      </VStack>
    </Card>
  );
}

export function PasswordForm() {
  const showToast = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const submit = async () => {
    setError(null);
    if (next.length < 10 || !/[A-Za-z]/.test(next) || !/[0-9]/.test(next)) return setError('Use at least 10 characters with letters and numbers.');
    if (next !== confirm) return setError('The new passwords do not match.');
    setIsSaving(true);
    const res = await authClient.changePassword({currentPassword: current, newPassword: next, revokeOtherSessions: true});
    setIsSaving(false);
    if (res.error) return setError(res.error.status === 400 || res.error.status === 401 ? 'Your current password is incorrect.' : 'Could not change the password. Try again.');
    setCurrent('');
    setNext('');
    setConfirm('');
    showToast({body: 'Password changed. Other sessions were signed out.'});
  };

  return (
    <Card>
      <VStack gap={3}>
        <Heading level={2}>Change password</Heading>
        {error ? <Banner status="error" title={error} /> : null}
        <TextInput label="Current password" type="password" value={current} onChange={setCurrent} autoComplete="current-password" isRequired width={360} />
        <TextInput label="New password" type="password" description="At least 10 characters, letters and numbers." value={next} onChange={setNext} autoComplete="new-password" isRequired width={360} />
        <TextInput label="Confirm new password" type="password" value={confirm} onChange={setConfirm} autoComplete="new-password" isRequired width={360} />
        <HStack>
          <Button label="Change password" variant="primary" isLoading={isSaving} onClick={() => void submit()} />
        </HStack>
      </VStack>
    </Card>
  );
}
