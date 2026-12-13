import type {Metadata} from 'next';
import {PageHeader, SurfaceCard} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {requirePageActor} from '@/server/authz';
import {ROLES} from '@/server/db/schema';
import {PERMISSIONS, ROLE_LABELS, ROLE_PERMISSIONS, type Permission} from '@/server/rbac';

export const metadata: Metadata = {title: 'Permission matrix'};

export default async function RolesPage() {
  await requirePageActor({workspace: 'admin', permission: 'user.manage', next: '/admin/users/roles'});
  const perms = Object.keys(PERMISSIONS) as Permission[];
  const roles = ROLES.filter((r) => r !== 'PUBLIC');

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-5 p-4 sm:p-6">
      <PageHeader
        title="Permission matrix"
        description="What each role may do. Permissions are enforced on the server for every page, action and download; hiding a button is never the only control. This matrix is generated from the code that enforces it."
        breadcrumbs={[{label: 'Users', href: '/admin/users'}, {label: 'Permission matrix'}]}
      />
      <SurfaceCard padding="none">
        <SimpleTable headers={['Permission', ...roles.map((r) => ROLE_LABELS[r].label)]}>
          {perms.map((p) => (
            <SimpleRow key={p}>
              <SimpleCell>
                <div className="flex flex-col">
                  <span className="text-body-2-medium text-text-primary">{PERMISSIONS[p]}</span>
                  <span className="font-mono text-caption-1-regular text-text-secondary">{p}</span>
                </div>
              </SimpleCell>
              {roles.map((r) => (
                <SimpleCell key={r}>
                  {ROLE_PERMISSIONS[r].includes(p) ? (
                    <span className="font-semibold text-accent-600">
                      ✓<span className="sr-only"> Allowed</span>
                    </span>
                  ) : (
                    <span className="text-text-tertiary">·</span>
                  )}
                </SimpleCell>
              ))}
            </SimpleRow>
          ))}
        </SimpleTable>
      </SurfaceCard>
      <SurfaceCard tone="muted">
        <div className="flex flex-col gap-2 text-body-2-regular text-text-secondary">
          {roles.map((r) => (
            <p key={r}>
              <strong className="font-semibold text-text-primary">{ROLE_LABELS[r].label}:</strong> {ROLE_LABELS[r].description}
            </p>
          ))}
        </div>
      </SurfaceCard>
    </div>
  );
}
