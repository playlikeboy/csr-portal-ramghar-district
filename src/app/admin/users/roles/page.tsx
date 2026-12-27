import type {Metadata} from 'next';
import {PageHeader, SurfaceCard} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {requirePageActor} from '@/server/authz';
import {ROLES} from '@/server/db/schema';
import {CORE_PORTAL_ROLES, PERMISSIONS, ROLE_LABELS, ROLE_PERMISSIONS, type Permission} from '@/server/rbac';

export const metadata: Metadata = {title: 'Permission matrix'};

export default async function RolesPage() {
  await requirePageActor({workspace: 'admin', permission: 'user.manage', next: '/admin/users/roles'});
  const perms = Object.keys(PERMISSIONS) as Permission[];
  const roles = [...CORE_PORTAL_ROLES];
  const legacyRoles = ROLES.filter((r) => r !== 'PUBLIC' && !CORE_PORTAL_ROLES.includes(r as (typeof CORE_PORTAL_ROLES)[number]));

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-[1440px] flex-col gap-5">
      <PageHeader
        title="Permission matrix"
        description="What each role may do. Permissions are enforced on the server for every page, action and download; hiding a button is never the only control. This matrix is generated from the code that enforces it."
        breadcrumbs={[{label: 'Users', href: '/admin/users'}, {label: 'Permission matrix'}]}
      />
      <SurfaceCard padding="none" className="min-w-0">
        <div className="w-full min-w-0 overflow-x-auto">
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
        </div>
      </SurfaceCard>
      <SurfaceCard tone="muted">
        <div className="flex flex-col gap-2 text-body-2-regular text-text-secondary">
          {roles.map((r) => (
            <p key={r}>
              <strong className="font-semibold text-text-primary">{ROLE_LABELS[r].label}:</strong> {ROLE_LABELS[r].description}
            </p>
          ))}
          <p className="border-t border-separator-border pt-2 text-caption-1-regular text-text-tertiary">
            Hidden / deactivated legacy roles ({legacyRoles.map((r) => ROLE_LABELS[r].label).join(', ')}) are preserved in the schema and consolidated under the Nodal Officer workflow.
          </p>
        </div>
      </SurfaceCard>
    </div>
  );
}
