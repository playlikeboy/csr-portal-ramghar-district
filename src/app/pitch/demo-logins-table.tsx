import {RiExternalLinkLine, RiKey2Line, RiLockPasswordLine, RiShieldCheckLine} from '@remixicon/react';
import {ButtonLink} from '@/components/base/buttons/button';
import {SurfaceCard, ToneChip} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {LEGACY_HIDDEN_ROLES, PORTAL_ACCOUNTS, SHARED_ACCOUNT_PASSWORD} from './pitch-content';

export function DemoLoginsTable() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border border-border-button-default bg-background-primary-default p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <RiLockPasswordLine className="mt-0.5 size-5 shrink-0 text-accent-600" aria-hidden />
          <div className="space-y-1">
            <p className="text-body-medium text-text-primary">
              Streamlined 3-Role Access Model + Public Portal
            </p>
            <p className="text-body-2-regular text-text-secondary">
              Sign in manually at{' '}
              <code className="border border-separator-border bg-background-secondary-default px-1.5 py-0.5 font-mono text-caption-1-semibold text-text-primary">
                /login
              </code>{' '}
              with the email below and seeded password{' '}
              <code className="border border-separator-border bg-background-secondary-default px-1.5 py-0.5 font-mono text-caption-1-semibold text-text-primary">
                {SHARED_ACCOUNT_PASSWORD}
              </code>
              . First officer sign-in prompts authenticator 2FA setup on{' '}
              <code className="border border-separator-border bg-background-secondary-default px-1.5 py-0.5 font-mono text-caption-1-semibold text-text-primary">
                /mfa
              </code>
              .
            </p>
          </div>
        </div>
        <ButtonLink href="/login" variant="primary" size="small" trailingIcon={RiKey2Line}>
          Open Sign In (/login)
        </ButtonLink>
      </div>

      <SimpleTable
        ariaLabel="Active portal login accounts and capabilities"
        headers={['Role & Scope', 'Sign-In Email & Workspace', 'Key Responsibilities', 'Action']}
      >
        {PORTAL_ACCOUNTS.map((acc) => (
          <SimpleRow key={acc.id}>
            <SimpleCell className="min-w-48">
              <div className="space-y-1.5">
                <p className="text-body-medium text-text-primary">{acc.roleTitle}</p>
                <ToneChip tone={acc.tone} label={acc.roleCode} />
                <p className="text-caption-2-regular text-text-tertiary">{acc.summary}</p>
              </div>
            </SimpleCell>
            <SimpleCell className="min-w-52">
              <div className="space-y-1">
                <p className="font-mono text-caption-1-semibold text-text-primary select-all">
                  {acc.email}
                </p>
                <p className="text-caption-2-regular text-text-secondary">
                  Lands on:{' '}
                  <code className="font-mono text-caption-2-semibold text-text-primary">
                    {acc.workspaceRoute}
                  </code>
                </p>
                <p className="text-caption-2-regular text-text-tertiary">{acc.workspaceLabel}</p>
              </div>
            </SimpleCell>
            <SimpleCell className="min-w-64">
              <ul className="space-y-1 text-caption-1-regular text-text-secondary">
                {acc.capabilities.map((cap) => (
                  <li key={cap} className="flex items-start gap-1.5">
                    <span className="mt-1.5 size-1 shrink-0 bg-accent-600" aria-hidden />
                    <span>{cap}</span>
                  </li>
                ))}
              </ul>
            </SimpleCell>
            <SimpleCell align="end" className="whitespace-nowrap">
              <ButtonLink
                href={acc.id === 'public' ? acc.workspaceRoute : '/login'}
                variant={acc.id === 'dc' ? 'primary' : 'secondary'}
                size="small"
                trailingIcon={RiExternalLinkLine}
              >
                {acc.id === 'public' ? 'Visit /' : 'Sign In'}
              </ButtonLink>
            </SimpleCell>
          </SimpleRow>
        ))}
      </SimpleTable>

      <SurfaceCard
        className="rounded-none border border-separator-border bg-background-secondary-default p-4 shadow-none"
      >
        <div className="flex items-start gap-3">
          <RiShieldCheckLine className="mt-0.5 size-5 shrink-0 text-text-secondary" aria-hidden />
          <div className="min-w-0 flex-1 space-y-2">
            <p className="text-body-2-medium text-text-primary">
              Hidden / Deactivated Legacy Roles (Consolidated for Simplicity)
            </p>
            <p className="text-caption-1-regular text-text-secondary">
              Legacy role routes remain preserved in code but their accounts are deactivated in the database and public self-registration (<code className="font-mono">/register</code>) redirects to <code className="font-mono">/login</code> so daily district operations run through DC Sir, the Nodal Officer, and the IT Administrator:
            </p>
            <div className="grid gap-2 pt-1 sm:grid-cols-2 lg:grid-cols-3">
              {LEGACY_HIDDEN_ROLES.map((item) => (
                <div
                  key={item.code}
                  className="border border-separator-border bg-background-primary-default px-3 py-2"
                >
                  <p className="text-caption-1-semibold text-text-primary">{item.label}</p>
                  <p className="font-mono text-caption-2-regular text-text-tertiary">{item.code}</p>
                  <p className="mt-1 text-caption-2-regular text-text-secondary">{item.status}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </SurfaceCard>
    </div>
  );
}
