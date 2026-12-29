import {ButtonLink} from '@/components/base/buttons/button';
import {MetadataGrid, PageHeader, SurfaceCard, ToneChip} from '@/components/ui/common';
import {PagedTable} from '@/components/ui/list-pagination';
import {SimpleCell, SimpleRow} from '@/components/ui/simple-table';
import {formatDateTime} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {ROLE_LABELS, ROLE_PERMISSIONS} from '@/server/rbac';
import {deptProfile} from '@/server/services/department';

export const metadata = {title: 'Department profile'};

export default async function DepartmentProfilePage() {
  const actor = await requirePageActor({workspace: 'department'});
  const {dept, users} = await deptProfile(actor);
  const nodal = users.find((u) => u.id === dept?.nodalContactUserId);

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-5">
      <PageHeader
        title={dept?.name ?? 'Department'}
        description={dept?.description ?? 'Department profile, team and your account.'}
        breadcrumbs={[{label: 'Department', href: '/department/dashboard'}, {label: 'Profile'}]}
        actions={
          <ButtonLink href="/account" variant="secondary">
            Manage my account
          </ButtonLink>
        }
      />

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <SurfaceCard title="Department">
          <MetadataGrid
            className="!grid-cols-1 sm:!grid-cols-2"
            items={[
              {label: 'Name', value: dept?.name ?? '—'},
              {label: 'Short name', value: dept?.shortName ?? '—'},
              {label: 'Official code', value: dept?.officialCode ?? '—'},
              {
                label: 'Nodal contact',
                value: nodal ? `${nodal.name}${nodal.designation ? `, ${nodal.designation}` : ''}` : '—',
              },
              {label: 'Status', value: dept?.active === false ? 'Inactive' : 'Active'},
            ]}
          />
        </SurfaceCard>

        <SurfaceCard title="You">
          <div className="flex flex-col gap-3">
            <MetadataGrid
              className="!grid-cols-1 sm:!grid-cols-2"
              items={[
                {label: 'Name', value: actor.name},
                {label: 'Email', value: actor.email},
                {label: 'Role', value: ROLE_LABELS[actor.role].label},
              ]}
            />
            <p className="text-body-2-regular text-text-secondary">{ROLE_LABELS[actor.role].description}</p>
            <div className="flex flex-col gap-1.5">
              <span className="text-caption-1-semibold text-text-secondary">What you can do</span>
              <div className="flex flex-wrap gap-1.5">
                {ROLE_PERMISSIONS[actor.role].map((perm) => (
                  <ToneChip key={perm} tone="neutral" label={perm} />
                ))}
              </div>
            </div>
          </div>
        </SurfaceCard>
      </div>

      <SurfaceCard title="Department team">
        <PagedTable pageSize={10} headers={['Name', 'Designation', 'Role', 'Email', 'Last sign-in']}>
          {users.map((u) => (
            <SimpleRow key={u.id}>
              <SimpleCell>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-body-medium text-text-primary">{u.name}</span>
                  {u.id === actor.id ? <ToneChip tone="info" label="You" /> : null}
                  {!u.isActive ? <ToneChip tone="neutral" label="Inactive" /> : null}
                </div>
              </SimpleCell>
              <SimpleCell>{u.designation ?? '—'}</SimpleCell>
              <SimpleCell>{ROLE_LABELS[u.role].label}</SimpleCell>
              <SimpleCell>{u.email}</SimpleCell>
              <SimpleCell>{u.lastLoginAt ? formatDateTime(u.lastLoginAt) : 'Never'}</SimpleCell>
            </SimpleRow>
          ))}
        </PagedTable>
      </SurfaceCard>

      <p className="text-caption-1-regular text-text-secondary">
        Team members and roles are managed by the District CSR Cell administrator.
      </p>
    </div>
  );
}
