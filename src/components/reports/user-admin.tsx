'use client';

import {useRouter} from 'next/navigation';
import {useState} from 'react';
import {RiCheckLine, RiDeleteBinLine, RiFileCopyLine, RiMore2Fill} from '@remixicon/react';
import {ReasonDialog} from '@/components/admin/record-actions';
import {Button} from '@/components/base/buttons/button';
import {Dropdown, DropdownDivider, DropdownItem, DropdownPopover, DropdownTrigger} from '@/components/base/dropdown/dropdown';
import {Input} from '@/components/base/input/input';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {Select, SelectItem} from '@/components/base/select/select';
import {Textarea} from '@/components/base/textarea/textarea';
import {AlertBanner} from '@/components/ui/common';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {changeRoleAction, createUserAction, deleteUserAction, resetPasswordAction, resetUserMfaAction, setUserActiveAction, suggestPasswordAction, updateUserProfileAction} from '@/server/actions/accounts';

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

function ScopeFields({
  role,
  departmentId,
  setDepartmentId,
  organizationId,
  setOrganizationId,
  opts,
  fieldError,
}: {
  role: string | null;
  departmentId: string | null;
  setDepartmentId: (v: string | null) => void;
  organizationId: string | null;
  setOrganizationId: (v: string | null) => void;
  opts: ScopeOptions;
  fieldError: (k: string) => string | undefined;
}) {
  if (role && DEPT_ROLES.includes(role)) {
    return (
      <div className="flex flex-col gap-1">
        <Select
          label="Department"
          placeholder="Select department"
          selectedKey={departmentId ?? undefined}
          onSelectionChange={(k) => setDepartmentId(k ? String(k) : null)}
          isRequired
          isInvalid={Boolean(fieldError('departmentId'))}
        >
          {opts.departments.map((o) => (
            <SelectItem key={o.value} id={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </Select>
        {fieldError('departmentId') ? (
          <span className="text-caption-1-regular text-text-error-primary">{fieldError('departmentId')}</span>
        ) : null}
      </div>
    );
  }
  if (role === 'CORPORATE_USER') {
    return (
      <div className="flex flex-col gap-1">
        <Select
          label="Company"
          placeholder="Select company"
          selectedKey={organizationId ?? undefined}
          onSelectionChange={(k) => setOrganizationId(k ? String(k) : null)}
          isRequired
          isInvalid={Boolean(fieldError('organizationId'))}
        >
          {opts.corporates.map((o) => (
            <SelectItem key={o.value} id={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </Select>
        {fieldError('organizationId') ? (
          <span className="text-caption-1-regular text-text-error-primary">{fieldError('organizationId')}</span>
        ) : null}
      </div>
    );
  }
  if (role === 'IMPLEMENTING_AGENCY_USER') {
    return (
      <div className="flex flex-col gap-1">
        <Select
          label="Implementing agency"
          placeholder="Select implementing agency"
          selectedKey={organizationId ?? undefined}
          onSelectionChange={(k) => setOrganizationId(k ? String(k) : null)}
          isRequired
          isInvalid={Boolean(fieldError('organizationId'))}
        >
          {opts.agencies.map((o) => (
            <SelectItem key={o.value} id={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </Select>
        {fieldError('organizationId') ? (
          <span className="text-caption-1-regular text-text-error-primary">{fieldError('organizationId')}</span>
        ) : null}
      </div>
    );
  }
  return null;
}

function PasswordField({value, onChange, errorMsg}: {value: string; onChange: (v: string) => void; errorMsg?: string}) {
  const [copied, setCopied] = useState(false);

  async function copyPassword() {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <div className="flex-1">
        <Input
          label="Temporary password"
          hint="At least 10 characters with letters and numbers. Share it through an official channel; the user changes it after signing in."
          value={value}
          onChange={onChange}
          isRequired
          isInvalid={Boolean(errorMsg)}
          errorMessage={errorMsg}
        />
      </div>
      <div className="flex gap-1.5">
        <Button type="button" variant="secondary" onClick={async () => onChange(await suggestPasswordAction())}>
          Generate
        </Button>
        {value ? (
          <Button
            type="button"
            variant="secondary"
            leadingIcon={copied ? RiCheckLine : RiFileCopyLine}
            onClick={() => void copyPassword()}
          >
            {copied ? 'Copied' : 'Copy'}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export function CreateUserButton({opts}: {opts: ScopeOptions}) {
  const [open, setOpen] = useState(false);
  const {run, isPending, error, fieldError} = useActionRunner();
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
      <Button
        variant="primary"
        onClick={() => {
          reset();
          setOpen(true);
        }}
      >
        Add user
      </Button>
      <Modal isOpen={open} onOpenChange={setOpen} size="md">
        <ModalHeader title="Add user" description="Accounts are created by administrators only. Public sign-up is closed." />
        <ModalBody>
          {created ? (
            <div className="flex flex-col gap-3">
              <AlertBanner status="success" title="User created" description={created} />
              <p className="text-body-2-regular text-text-secondary">Copy the temporary password now. It is not shown again.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {error ? <AlertBanner status="error" title={error} /> : null}
              <Input
                label="Full name"
                value={name}
                onChange={setName}
                isRequired
                isInvalid={Boolean(fieldError('name'))}
                errorMessage={fieldError('name')}
              />
              <Input
                label="Official email"
                type="email"
                value={email}
                onChange={setEmail}
                isRequired
                isInvalid={Boolean(fieldError('email'))}
                errorMessage={fieldError('email')}
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input label="Designation" value={designation} onChange={setDesignation} />
                <Input label="Phone" value={phone} onChange={setPhone} />
              </div>
              <div className="flex flex-col gap-1">
                <Select
                  label="Role"
                  placeholder="Select role"
                  selectedKey={role ?? undefined}
                  onSelectionChange={(k) => setRole(k ? String(k) : null)}
                  isRequired
                  isInvalid={Boolean(fieldError('role'))}
                >
                  {opts.roles.map((r) => (
                    <SelectItem key={r.value} id={r.value}>
                      {r.label}
                    </SelectItem>
                  ))}
                </Select>
                {fieldError('role') ? <span className="text-caption-1-regular text-text-error-primary">{fieldError('role')}</span> : null}
              </div>
              <ScopeFields
                role={role}
                departmentId={departmentId}
                setDepartmentId={setDepartmentId}
                organizationId={organizationId}
                setOrganizationId={setOrganizationId}
                opts={opts}
                fieldError={fieldError}
              />
              <PasswordField value={tempPassword} onChange={setTempPassword} errorMsg={fieldError('tempPassword')} />
            </div>
          )}
        </ModalBody>
        <ModalFooter>
          {created ? (
            <Button variant="primary" onClick={() => setOpen(false)}>
              Done
            </Button>
          ) : (
            <>
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" isLoading={isPending} onClick={() => void save()}>
                Create user
              </Button>
            </>
          )}
        </ModalFooter>
      </Modal>
    </>
  );
}

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  mfaEnabled?: boolean;
  departmentId: string | null;
  organizationId: string | null;
  designation: string | null;
  phone: string | null;
}

function EditUserDialog({user, isSelf, onClose}: {user: UserRow; isSelf: boolean; onClose: () => void}) {
  const {run, isPending, error, fieldError} = useActionRunner();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [designation, setDesignation] = useState(user.designation ?? '');
  const [phone, setPhone] = useState(user.phone ?? '');
  const isNewEmail = email.trim().toLowerCase() !== user.email.toLowerCase();

  const save = async () => {
    const res = await run(() => updateUserProfileAction({userId: user.id, name, email, designation, phone}));
    if (res.ok) onClose();
  };

  return (
    <Modal isOpen onOpenChange={(open) => !open && !isPending && onClose()} size="md" isDismissable={!isPending}>
      <ModalHeader title="Edit details" description={user.name} />
      <ModalBody className="flex flex-col gap-4">
        {error ? <AlertBanner status="error" title={error} /> : null}
        <Input label="Full name" value={name} onChange={setName} maxLength={120} isRequired isInvalid={Boolean(fieldError('name'))} errorMessage={fieldError('name')} />
        <Input
          label="Sign-in email"
          type="email"
          value={email}
          onChange={setEmail}
          isRequired
          isDisabled={isSelf}
          hint={isSelf ? 'Change your own email on your account page.' : isNewEmail ? 'The user is signed out and must sign in with the new email.' : undefined}
          isInvalid={Boolean(fieldError('email'))}
          errorMessage={fieldError('email')}
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input label="Designation" value={designation} onChange={setDesignation} maxLength={120} />
          <Input label="Phone" type="tel" value={phone} onChange={setPhone} maxLength={30} />
        </div>
      </ModalBody>
      <ModalFooter>
        <Button variant="ghost" onClick={onClose} disabled={isPending}>
          Cancel
        </Button>
        <Button variant="primary" isLoading={isPending} disabled={isPending || !name.trim() || !email.trim()} onClick={() => void save()}>
          Save
        </Button>
      </ModalFooter>
    </Modal>
  );
}

export function UserRowActions({user, opts, isSelf}: {user: UserRow; opts: ScopeOptions; isSelf: boolean}) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [dialog, setDialog] = useState<null | 'edit' | 'delete'>(null);
  const [mode, setMode] = useState<null | 'role' | 'password' | 'mfa' | 'active'>(null);
  const {run, isPending, error, fieldError} = useActionRunner();
  const [role, setRole] = useState<string | null>(user.role);
  const [departmentId, setDepartmentId] = useState<string | null>(user.departmentId);
  const [organizationId, setOrganizationId] = useState<string | null>(user.organizationId);
  const [reason, setReason] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const close = () => {
    setMode(null);
    setReason('');
    setTempPassword('');
  };

  return (
    <>
      <Dropdown isOpen={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownTrigger className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-body-2-medium text-text-primary transition-colors hover:bg-background-secondary-hover">
          <span>Manage</span>
          <RiMore2Fill className="size-4 text-foreground-icon-secondary" aria-hidden />
        </DropdownTrigger>
        <DropdownPopover aria-label={`Actions for ${user.name}`} placement="bottom end" variant="compact">
          <DropdownItem
            onSelect={() => {
              setMenuOpen(false);
              setDialog('edit');
            }}
          >
            Edit details
          </DropdownItem>
          <DropdownItem
            className={isSelf ? 'pointer-events-none opacity-50' : undefined}
            onSelect={() => {
              if (isSelf) return;
              setMenuOpen(false);
              setMode('role');
            }}
          >
            <div className="flex flex-col items-start">
              <span>Change role</span>
              {isSelf ? <span className="text-caption-1-regular text-text-secondary">Another admin must change your role</span> : null}
            </div>
          </DropdownItem>
          <DropdownItem
            onSelect={() => {
              setMenuOpen(false);
              setMode('password');
            }}
          >
            Reset password
          </DropdownItem>
          <DropdownItem
            onSelect={() => {
              setMenuOpen(false);
              setMode('mfa');
            }}
          >
            {user.mfaEnabled ? 'Reset MFA (re-scan QR)' : 'Clear pending MFA setup'}
          </DropdownItem>
          <DropdownItem
            onSelect={() => {
              setMenuOpen(false);
              router.push(`/admin/audit-logs?actor=${user.id}`);
            }}
          >
            View activity
          </DropdownItem>
          <DropdownDivider />
          <DropdownItem
            className={isSelf && user.isActive ? 'pointer-events-none opacity-50' : user.isActive ? 'text-text-error-primary' : undefined}
            onSelect={() => {
              if (isSelf && user.isActive) return;
              setMenuOpen(false);
              setMode('active');
            }}
          >
            {user.isActive ? 'Deactivate' : 'Reactivate'}
          </DropdownItem>
          {isSelf ? null : (
            <DropdownItem
              className="text-text-error-primary"
              onSelect={() => {
                setMenuOpen(false);
                setDialog('delete');
              }}
            >
              Delete
            </DropdownItem>
          )}
        </DropdownPopover>
      </Dropdown>

      {dialog === 'edit' ? <EditUserDialog user={user} isSelf={isSelf} onClose={() => setDialog(null)} /> : null}
      {dialog === 'delete' ? (
        <ReasonDialog
          title="Delete this account?"
          description={`${user.name} · ${user.email}. Works only for a login that has done no work yet. Otherwise deactivate it.`}
          confirmLabel="Delete"
          isDanger
          icon={RiDeleteBinLine}
          onConfirm={(why) => deleteUserAction({userId: user.id, reason: why})}
          onClose={() => setDialog(null)}
        />
      ) : null}

      <Modal isOpen={mode !== null} onOpenChange={(o) => !o && close()} size="md">
        <ModalHeader
          title={
            mode === 'role'
              ? 'Change role'
              : mode === 'password'
                ? 'Reset password'
                : mode === 'mfa'
                  ? 'Reset Authenticator MFA'
                  : user.isActive
                    ? 'Deactivate user'
                    : 'Reactivate user'
          }
          description={`${user.name} · ${user.email}`}
          tone={mode === 'active' && user.isActive ? 'danger' : 'default'}
        />
        <ModalBody>
          <div className="flex flex-col gap-4">
            {error ? <AlertBanner status="error" title={error} /> : null}
            {mode === 'role' ? (
              <>
                <Select
                  label="New role"
                  selectedKey={role ?? undefined}
                  onSelectionChange={(k) => setRole(k ? String(k) : null)}
                  isRequired
                >
                  {opts.roles.map((r) => (
                    <SelectItem key={r.value} id={r.value}>
                      {r.label}
                    </SelectItem>
                  ))}
                </Select>
                <ScopeFields
                  role={role}
                  departmentId={departmentId}
                  setDepartmentId={setDepartmentId}
                  organizationId={organizationId}
                  setOrganizationId={setOrganizationId}
                  opts={opts}
                  fieldError={fieldError}
                />
                <Textarea
                  label="Reason (recorded in the audit trail)"
                  value={reason}
                  onChange={setReason}
                  rows={2}
                  isRequired
                  isInvalid={Boolean(fieldError('reason'))}
                  hint={fieldError('reason')}
                />
                <p className="text-body-2-regular text-text-secondary">
                  The user is signed out everywhere and gets the new permissions at next sign-in.
                </p>
              </>
            ) : mode === 'password' ? (
              <>
                <PasswordField value={tempPassword} onChange={setTempPassword} errorMsg={fieldError('tempPassword')} />
                <p className="text-body-2-regular text-text-secondary">All of the user’s sessions end immediately.</p>
              </>
            ) : mode === 'mfa' ? (
              <>
                <Textarea label="Reason (recorded in audit log)" value={reason} onChange={setReason} rows={2} />
                <p className="text-body-2-regular text-text-secondary">
                  Clears the user’s existing authenticator key and signs them out. On next sign-in they will scan a new QR code on /mfa.
                </p>
              </>
            ) : (
              <>
                <Textarea label="Reason" value={reason} onChange={setReason} rows={2} />
                <p className="text-body-2-regular text-text-secondary">
                  {user.isActive
                    ? 'The user is signed out immediately and cannot sign in until reactivated. Their records and history are kept.'
                    : 'The user can sign in again with their existing password.'}
                </p>
              </>
            )}
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button
            variant={mode === 'active' && user.isActive ? 'danger' : 'primary'}
            isLoading={isPending}
            onClick={async () => {
              const res =
                mode === 'role'
                  ? await run(() => changeRoleAction({userId: user.id, role, departmentId, organizationId, reason}))
                  : mode === 'password'
                    ? await run(() => resetPasswordAction({userId: user.id, tempPassword}))
                    : mode === 'mfa'
                      ? await run(() => resetUserMfaAction({userId: user.id, reason}))
                      : await run(() => setUserActiveAction({userId: user.id, isActive: !user.isActive, reason}));
              if (res.ok) close();
            }}
          >
            {mode === 'role'
              ? 'Change role'
              : mode === 'password'
                ? 'Set password'
                : mode === 'mfa'
                  ? 'Reset MFA'
                  : user.isActive
                    ? 'Deactivate'
                    : 'Reactivate'}
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
}
