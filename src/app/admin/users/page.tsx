import type {Metadata} from 'next';
import {and, asc, count, eq, ilike, isNull, or, sql, type SQL} from 'drizzle-orm';
import {UrlPagination} from '@/components/admin/url-pagination';
import {ButtonLink} from '@/components/base/buttons/button';
import {UrlFilters, type FilterField} from '@/components/reports/url-filters';
import {CreateUserButton, UserRowActions, type ScopeOptions} from '@/components/reports/user-admin';
import {EmptyStateCard, PageHeader, SurfaceCard, ToneChip} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {formatDateTime} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {ROLES, type Role} from '@/server/db/schema';
import {CORE_PORTAL_ROLES, ROLE_LABELS} from '@/server/rbac';

export const metadata: Metadata = {title: 'Users and roles'};
const PAGE_SIZE = 25;

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requirePageActor({workspace: 'admin', permission: 'user.manage', next: '/admin/users'});
  const sp = await searchParams;
  const g = (k: string) => {
    const v = sp[k];
    return ((Array.isArray(v) ? v[0] : v) ?? '').trim();
  };
  const roles = g('role')
    .split(',')
    .filter((r): r is Role => (ROLES as readonly string[]).includes(r));
  const active = g('active') || 'yes';
  const dept = g('department');
  const org = g('organization');
  const q = g('q').slice(0, 100);
  const page = Math.max(1, Number(g('page')) || 1);

  const u = schema.user;
  const conds: SQL[] = [];
  if (roles.length) conds.push(or(...roles.map((r) => eq(u.role, r)))!);
  if (active === 'yes') conds.push(eq(u.isActive, true));
  else if (active === 'no') conds.push(eq(u.isActive, false));
  if (/^[0-9a-f-]{36}$/i.test(dept)) conds.push(eq(u.departmentId, dept));
  if (/^[0-9a-f-]{36}$/i.test(org)) conds.push(eq(u.organizationId, org));
  if (q) conds.push(or(ilike(u.name, `%${q}%`), ilike(u.email, `%${q}%`), ilike(u.designation, `%${q}%`))!);
  const where = conds.length ? and(...conds) : undefined;

  const db = getDb();
  const [rows, [{n}], depts, orgs, roleCounts] = await Promise.all([
    db
      .select({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        isActive: u.isActive,
        mfaEnabled: u.mfaEnabled,
        designation: u.designation,
        phone: u.phone,
        departmentId: u.departmentId,
        organizationId: u.organizationId,
        lastLoginAt: u.lastLoginAt,
        deptName: schema.department.name,
        orgName: sql<string | null>`coalesce(${schema.organization.displayName}, ${schema.organization.legalName})`,
      })
      .from(u)
      .leftJoin(schema.department, eq(schema.department.id, u.departmentId))
      .leftJoin(schema.organization, eq(schema.organization.id, u.organizationId))
      .where(where)
      .orderBy(asc(u.name))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({n: count()}).from(u).where(where),
    db.select({id: schema.department.id, name: schema.department.name}).from(schema.department).where(eq(schema.department.active, true)).orderBy(asc(schema.department.name)),
    db.select({id: schema.organization.id, name: sql<string>`coalesce(${schema.organization.displayName}, ${schema.organization.legalName})`, kind: schema.organization.kind}).from(schema.organization).where(isNull(schema.organization.deletedAt)).orderBy(asc(schema.organization.legalName)),
    db.select({role: u.role, n: count()}).from(u).groupBy(u.role),
  ]);
  const rc = new Map(roleCounts.map((r) => [r.role, r.n]));

  const opts: ScopeOptions = {
    roles: CORE_PORTAL_ROLES.map((r) => ({value: r, label: ROLE_LABELS[r].label})),
    departments: depts.map((d) => ({value: d.id, label: d.name})),
    corporates: orgs.filter((o) => o.kind === 'CORPORATE').map((o) => ({value: o.id, label: o.name})),
    agencies: orgs.filter((o) => o.kind === 'IMPLEMENTING_AGENCY').map((o) => ({value: o.id, label: o.name})),
  };
  const fields: FilterField[] = [
    {key: 'q', label: 'Search', type: 'text', placeholder: 'Name, email, designation'},
    {
      key: 'role',
      label: 'Role',
      type: 'multi',
      width: 240,
      options: CORE_PORTAL_ROLES.map((r) => ({value: r, label: ROLE_LABELS[r].label, count: rc.get(r) ?? 0})),
    },
    {key: 'active', label: 'Status', type: 'select', defaultValue: 'yes', options: [{value: 'all', label: 'All statuses'}, {value: 'yes', label: 'Active'}, {value: 'no', label: 'Deactivated'}]},
    {key: 'department', label: 'Department', type: 'select', width: 240, options: opts.departments},
    {key: 'organization', label: 'Organization', type: 'select', width: 240, options: orgs.map((o) => ({value: o.id, label: o.name}))},
  ];

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        title="Users and roles"
        description="Create accounts, assign roles and scope, reset passwords and deactivate access. Every change is audited. Administrators manage access but hold no approval authority."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Users'}]}
        actions={
          <div className="flex max-w-full flex-wrap gap-2">
            <ButtonLink href="/admin/users/roles" variant="secondary">
              Permission matrix
            </ButtonLink>
            <CreateUserButton opts={opts} />
          </div>
        }
      />

      <UrlFilters fields={fields} resultCount={n} resultLabel="users" />

      <SurfaceCard padding="none" className="min-w-0">
        {rows.length === 0 ? (
          <div className="p-4">
            <EmptyStateCard
              title={q || roles.length || dept || org || active !== 'yes' ? 'No users match these filters' : 'No active users'}
              description={
                q || roles.length || dept || org || active !== 'yes'
                  ? 'Clear a filter to see more accounts.'
                  : 'Create an account, or switch Status to All statuses to include deactivated users.'
              }
            />
          </div>
        ) : (
          <div className="w-full min-w-0 overflow-x-auto">
          <SimpleTable headers={['Name', 'Role', 'Scope', 'Status', 'Last sign-in', 'Actions']}>
            {rows.map((r) => (
              <SimpleRow key={r.id}>
                <SimpleCell>
                  <div className="flex flex-col">
                    <span className="text-body-medium text-text-primary">
                      {r.name}
                      {r.id === actor.id ? ' (you)' : ''}
                    </span>
                    <span className="text-caption-1-regular text-text-secondary">
                      {r.email}
                      {r.designation ? ` · ${r.designation}` : ''}
                    </span>
                  </div>
                </SimpleCell>
                <SimpleCell>
                  <ToneChip
                    label={ROLE_LABELS[r.role].label}
                    tone={
                      r.role === 'SYSTEM_ADMIN'
                        ? 'purple'
                        : r.role === 'COMPETENT_AUTHORITY' || r.role === 'DISTRICT_CSR_NODAL_OFFICER'
                          ? 'blue'
                          : 'neutral'
                    }
                  />
                </SimpleCell>
                <SimpleCell>{r.deptName ?? r.orgName ?? 'District-wide'}</SimpleCell>
                <SimpleCell>
                  <div className="flex flex-wrap gap-1.5">
                    {r.isActive ? <ToneChip label="Active" tone="green" /> : <ToneChip label="Deactivated" tone="red" />}
                    {r.mfaEnabled ? <ToneChip label="MFA Active" tone="info" /> : <ToneChip label="MFA Pending" tone="neutral" />}
                  </div>
                </SimpleCell>
                <SimpleCell className="text-body-2-regular text-text-secondary">
                  {r.lastLoginAt ? formatDateTime(r.lastLoginAt) : 'Never'}
                </SimpleCell>
                <SimpleCell align="end">
                  <UserRowActions
                    user={{
                      id: r.id,
                      name: r.name,
                      email: r.email,
                      role: r.role,
                      isActive: r.isActive,
                      mfaEnabled: r.mfaEnabled,
                      departmentId: r.departmentId,
                      organizationId: r.organizationId,
                      designation: r.designation,
                      phone: r.phone,
                    }}
                    opts={opts}
                    isSelf={r.id === actor.id}
                  />
                </SimpleCell>
              </SimpleRow>
            ))}
          </SimpleTable>
          </div>
        )}
      </SurfaceCard>

      <UrlPagination page={page} pageSize={PAGE_SIZE} total={n} />
    </div>
  );
}
