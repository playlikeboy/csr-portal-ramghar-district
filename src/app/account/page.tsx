import type {Metadata} from 'next';
import {headers} from 'next/headers';
import {eq} from 'drizzle-orm';
import {requirePageActor} from '@/server/authz';
import {getAuth} from '@/server/auth';
import {getDb, schema} from '@/server/db';
import {ROLE_LABELS} from '@/server/rbac';
import {WorkspaceLayout} from '@/components/shell/workspace-layout';
import {MetadataGrid, PageHeader, SurfaceCard} from '@/components/ui/common';
import {formatDateTime} from '@/lib/format';
import {workspaceForRole} from '../notifications/role-workspace';
import {EmailForm, PasswordForm} from '@/components/account/sign-in-forms';
import {GuideCard, ProfileForm, SessionsCard} from './account-forms';
import {MfaCard} from './mfa-card';
import {getUserMfaSummary} from '@/server/services/mfa';

export const metadata: Metadata = {title: 'My account'};

export default async function AccountPage() {
  const actor = await requirePageActor({next: '/account'});
  const ws = workspaceForRole(actor.role);
  const db = getDb();
  const [u] = await db.select().from(schema.user).where(eq(schema.user.id, actor.id));
  const [dept] = actor.departmentId ? await db.select({name: schema.department.name}).from(schema.department).where(eq(schema.department.id, actor.departmentId)) : [];
  const [org] = actor.organizationId
    ? await db.select({name: schema.organization.legalName}).from(schema.organization).where(eq(schema.organization.id, actor.organizationId))
    : [];
  const [session, mfa] = await Promise.all([
    getAuth().api.getSession({headers: await headers()}),
    getUserMfaSummary(actor.id, actor.role),
  ]);

  return (
    <WorkspaceLayout workspace={ws.workspace} workspaceLabel={ws.label} nav={ws.nav}>
      <PageHeader title="My account" description="Your profile, email, password and signed-in devices." />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-6">
          <SurfaceCard>
            <div className="flex flex-col gap-4">
              <h2 className="text-title-3-semibold text-text-primary">Access</h2>
              <MetadataGrid
                className="sm:grid-cols-2 lg:grid-cols-2"
                items={[
                  {label: 'Email', value: actor.email},
                  {
                    label: 'Role',
                    value: (
                      <div className="flex flex-col">
                        <span>{ROLE_LABELS[actor.role].label}</span>
                        <span className="text-caption-1-regular text-text-tertiary">{ROLE_LABELS[actor.role].description}</span>
                      </div>
                    ),
                  },
                  ...(dept ? [{label: 'Department', value: dept.name}] : []),
                  ...(org ? [{label: 'Organization', value: org.name}] : []),
                  {label: 'Last sign-in', value: formatDateTime(u?.lastLoginAt ?? null)},
                ]}
              />
              <p className="text-caption-1-regular text-text-tertiary">
                Your role, department and organization are set by the district team. Contact them if these are wrong.
              </p>
            </div>
          </SurfaceCard>
          <ProfileForm initial={{name: u?.name ?? actor.name, designation: u?.designation ?? null, phone: u?.phone ?? null}} />
          <GuideCard />
        </div>
        <div className="flex flex-col gap-6 lg:col-span-6">
          <EmailForm />
          <PasswordForm />
          <MfaCard enabled={mfa.enabled} required={mfa.required} enforcedInProduction={mfa.enforcedInProduction} />
          <SessionsCard currentToken={session?.session.token ?? null} />
        </div>
      </div>
    </WorkspaceLayout>
  );
}
