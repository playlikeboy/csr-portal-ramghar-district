'use client';

import {useState} from 'react';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {TextInput} from '@astryxdesign/core/TextInput';
import {TextArea} from '@astryxdesign/core/TextArea';
import {Selector} from '@astryxdesign/core/Selector';
import {Button} from '@astryxdesign/core/Button';
import {Banner} from '@astryxdesign/core/Banner';
import {Text} from '@astryxdesign/core/Text';
import {DropdownMenu, DropdownMenuItem} from '@astryxdesign/core/DropdownMenu';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {changeRoleAction, createUserAction, resetPasswordAction, setUserActiveAction, suggestPasswordAction} from '@/server/actions/accounts';

export interface Opt {
  value: string;
  label: string;
}
export interface ScopeOptions {
  roles: Opt[];
  departments: Opt[];
  corporates: Opt[];
  agencies: Opt[];
}
const DEPT_ROLES = ['DEPARTMENT_SUBMITTER', 'DEPARTMENT_REVIEWER'];

function ScopeFields({role, departmentId, setDepartmentId, organizationId, setOrganizationId, opts, fieldStatus}: {role: string | null; departmentId: string | null; setDepartmentId: (v: string | null) => void; organizationId: string | null; setOrganizationId: (v: string | null) => void; opts: ScopeOptions; fieldStatus: (k: string) => {type: 'error'; message: string} | undefined}) {
  if (role && DEPT_ROLES.includes(role)) return <Selector hasClear label="Department" options={opts.departments} value={departmentId} onChange={setDepartmentId} hasSearch isRequired status={fieldStatus('departmentId')} />;
  if (role === 'CORPORATE_USER') return <Selector hasClear label="Company" options={opts.corporates} value={organizationId} onChange={setOrganizationId} hasSearch isRequired status={fieldStatus('organizationId')} />;
  if (role === 'IMPLEMENTING_AGENCY_USER') return <Selector hasClear label="Implementing agency" options={opts.agencies} value={organizationId} onChange={setOrganizationId} hasSearch isRequired status={fieldStatus('organizationId')} />;
  return null;
}

function PasswordField({value, onChange, status}: {value: string; onChange: (v: string) => void; status?: {type: 'error'; message: string}}) {
  return (
    <HStack gap={2} vAlign="end">
      <TextInput label="Temporary password" description="At least 10 characters with letters and numbers. Share it through an official channel; the user changes it after signing in." value={value} onChange={onChange} isRequired status={status} />
      <Button label="Generate" variant="secondary" onClick={async () => onChange(await suggestPasswordAction())} />
    </HStack>
  );
}

export function CreateUserButton({opts}: {opts: ScopeOptions}) {
  const [open, setOpen] = useState(false);
  const {run, isPending, error, fieldStatus} = useActionRunner();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [designation, setDesignation] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<string | null>(null);
  const [departmentId, setDepartmentId] = useState<string | null>(null);
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [tempPassword, setTempPassword] = useState('');
  const [created, setCreated] = useState<string | null>(null);

  const reset = () => {
    setName('');
    setEmail('');
    setDesignation('');
    setPhone('');
    setRole(null);
    setDepartmentId(null);
    setOrganizationId(null);
    setTempPassword('');
    setCreated(null);
  };
  const save = async () => {
    const res = await run(() => createUserAction({name, email, designation, phone, role, departmentId, organizationId, tempPassword}));
    if (res.ok) setCreated(`${email} · temporary password: ${tempPassword}`);
  };

  return (
    <>
      <Button label="Add user" variant="primary" onClick={() => (reset(), setOpen(true))} />
      {open ? (
        <Dialog isOpen onOpenChange={setOpen} width={560} purpose="form" padding={5}>
          <VStack gap={4}>
            <DialogHeader title="Add user" subtitle="Accounts are created by administrators only. Public sign-up is closed." onOpenChange={setOpen} />
            {created ? (
              <VStack gap={3}>
                <Banner status="success" title="User created" description={created} />
                <Text type="supporting">Copy the temporary password now. It is not shown again.</Text>
                <HStack hAlign="end">
                  <Button label="Done" variant="primary" onClick={() => setOpen(false)} />
                </HStack>
              </VStack>
            ) : (
              <>
                {error ? <Banner status="error" title={error} /> : null}
                <TextInput label="Full name" value={name} onChange={setName} isRequired status={fieldStatus('name')} />
                <TextInput label="Official email" type="email" value={email} onChange={setEmail} isRequired status={fieldStatus('email')} />
                <HStack gap={3}>
                  <TextInput label="Designation" value={designation} onChange={setDesignation} isOptional />
                  <TextInput label="Phone" value={phone} onChange={setPhone} isOptional />
                </HStack>
                <Selector hasClear label="Role" options={opts.roles} value={role} onChange={setRole} isRequired status={fieldStatus('role')} />
                <ScopeFields role={role} departmentId={departmentId} setDepartmentId={setDepartmentId} organizationId={organizationId} setOrganizationId={setOrganizationId} opts={opts} fieldStatus={fieldStatus} />
                <PasswordField value={tempPassword} onChange={setTempPassword} status={fieldStatus('tempPassword')} />
                <HStack gap={2} hAlign="end">
                  <Button label="Cancel" variant="ghost" onClick={() => setOpen(false)} />
                  <Button label="Create user" variant="primary" isLoading={isPending} onClick={() => void save()} />
                </HStack>
              </>
            )}
          </VStack>
        </Dialog>
      ) : null}
    </>
  );
}

export function UserRowActions({user, opts, isSelf}: {user: {id: string; name: string; email: string; role: string; isActive: boolean; departmentId: string | null; organizationId: string | null}; opts: ScopeOptions; isSelf: boolean}) {
  const [mode, setMode] = useState<null | 'role' | 'password' | 'active'>(null);
  const {run, isPending, error, fieldStatus} = useActionRunner();
  const [role, setRole] = useState<string | null>(user.role);
  const [departmentId, setDepartmentId] = useState<string | null>(user.departmentId);
  const [organizationId, setOrganizationId] = useState<string | null>(user.organizationId);
  const [reason, setReason] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const close = () => (setMode(null), setReason(''), setTempPassword(''));

  return (
    <>
      <DropdownMenu button={{label: 'Manage', size: 'sm', variant: 'ghost'}} alignment="end">
        <DropdownMenuItem label="Change role" description={isSelf ? 'Another administrator must change your role' : undefined} isDisabled={isSelf} onClick={() => setMode('role')} />
        <DropdownMenuItem label="Reset password" onClick={() => setMode('password')} />
        <DropdownMenuItem label={user.isActive ? 'Deactivate' : 'Reactivate'} variant={user.isActive ? 'destructive' : 'default'} isDisabled={isSelf && user.isActive} onClick={() => setMode('active')} />
        <DropdownMenuItem label="View activity" href={`/admin/audit-logs?actor=${user.id}`} />
      </DropdownMenu>
      {mode ? (
        <Dialog isOpen onOpenChange={(o) => (o ? undefined : close())} width={520} purpose="form" padding={5}>
          <VStack gap={4}>
            <DialogHeader title={mode === 'role' ? 'Change role' : mode === 'password' ? 'Reset password' : user.isActive ? 'Deactivate user' : 'Reactivate user'} subtitle={`${user.name} · ${user.email}`} onOpenChange={(o) => (o ? undefined : close())} />
            {error ? <Banner status="error" title={error} /> : null}
            {mode === 'role' ? (
              <>
                <Selector hasClear label="New role" options={opts.roles} value={role} onChange={setRole} isRequired />
                <ScopeFields role={role} departmentId={departmentId} setDepartmentId={setDepartmentId} organizationId={organizationId} setOrganizationId={setOrganizationId} opts={opts} fieldStatus={fieldStatus} />
                <TextArea label="Reason (recorded in the audit trail)" value={reason} onChange={setReason} rows={2} isRequired status={fieldStatus('reason')} />
                <Text type="supporting" size="sm">
                  The user is signed out everywhere and gets the new permissions at next sign-in.
                </Text>
              </>
            ) : mode === 'password' ? (
              <>
                <PasswordField value={tempPassword} onChange={setTempPassword} status={fieldStatus('tempPassword')} />
                <Text type="supporting" size="sm">
                  All of the user’s sessions end immediately.
                </Text>
              </>
            ) : (
              <>
                <TextArea label="Reason" value={reason} onChange={setReason} rows={2} isOptional />
                <Text type="supporting" size="sm">
                  {user.isActive ? 'The user is signed out immediately and cannot sign in until reactivated. Their records and history are kept.' : 'The user can sign in again with their existing password.'}
                </Text>
              </>
            )}
            <HStack gap={2} hAlign="end">
              <Button label="Cancel" variant="ghost" onClick={close} />
              <Button
                label={mode === 'role' ? 'Change role' : mode === 'password' ? 'Set password' : user.isActive ? 'Deactivate' : 'Reactivate'}
                variant={mode === 'active' && user.isActive ? 'destructive' : 'primary'}
                isLoading={isPending}
                onClick={async () => {
                  const res =
                    mode === 'role'
                      ? await run(() => changeRoleAction({userId: user.id, role, departmentId, organizationId, reason}))
                      : mode === 'password'
                        ? await run(() => resetPasswordAction({userId: user.id, tempPassword}))
                        : await run(() => setUserActiveAction({userId: user.id, isActive: !user.isActive, reason}));
                  if (res.ok) close();
                }}
              />
            </HStack>
          </VStack>
        </Dialog>
      ) : null}
    </>
  );
}
