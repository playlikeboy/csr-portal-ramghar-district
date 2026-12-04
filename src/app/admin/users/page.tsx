import type {Metadata} from 'next';
import {and, asc, count, eq, ilike, or, sql, type SQL} from 'drizzle-orm';
import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Text} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {requirePageActor} from '@/server/authz';
import {ROLE_LABELS} from '@/server/rbac';
import {getDb, schema} from '@/server/db';
import {ROLES, type Role} from '@/server/db/schema';
import {formatDateTime} from '@/lib/format';
import {PageHeader} from '@/components/ui/common';
import {UrlFilters, type FilterField} from '@/components/reports/url-filters';
import {CreateUserButton, UserRowActions, type ScopeOptions} from '@/components/reports/user-admin';
import {UrlPagination} from '@/components/admin/url-pagination';

export const metadata: Metadata = {title: 'Users and roles'};
const PAGE_SIZE = 25;

export default async function UsersPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const actor = await requirePageActor({workspace: 'admin', permission: 'user.manage', next: '/admin/users'});
  const sp = await searchParams;
  const g = (k: string) => {
    const v = sp[k];
    return ((Array.isArray(v) ? v[0] : v) ?? '').trim();
  };
  const roles = g('role')
    .split(',')
    .filter((r): r is Role => (ROLES as readonly string[]).includes(r));
  const active = g('active');
  const dept = g('department');
  const org = g('organization');
  const q = g('q').slice(0, 100);
  const page = Math.max(1, Number(g('page')) || 1);

  const u = schema.user;
  const conds: SQL[] = [];
  if (roles.length) conds.push(or(...roles.map((r) => eq(u.role, r)))!);
  if (active === 'yes') conds.push(eq(u.isActive, true));
  if (active === 'no') conds.push(eq(u.isActive, false));
  if (/^[0-9a-f-]{36}$/i.test(dept)) conds.push(eq(u.departmentId, dept));
  if (/^[0-9a-f-]{36}$/i.test(org)) conds.push(eq(u.organizationId, org));
  if (q) conds.push(or(ilike(u.name, `%${q}%`), ilike(u.email, `%${q}%`), ilike(u.designation, `%${q}%`))!);
  const where = conds.length ? and(...conds) : undefined;

  const db = getDb();
  const [rows, [{n}], depts, orgs, roleCounts] = await Promise.all([
    db
      .select({id: u.id, name: u.name, email: u.email, role: u.role, isActive: u.isActive, designation: u.designation, departmentId: u.departmentId, organizationId: u.organizationId, lastLoginAt: u.lastLoginAt, deptName: schema.department.name, orgName: sql<string | null>`coalesce(${schema.organization.displayName}, ${schema.organization.legalName})`})
      .from(u)
      .leftJoin(schema.department, eq(schema.department.id, u.departmentId))
      .leftJoin(schema.organization, eq(schema.organization.id, u.organizationId))
      .where(where)
      .orderBy(asc(u.name))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({n: count()}).from(u).where(where),
    db.select({id: schema.department.id, name: schema.department.name}).from(schema.department).where(eq(schema.department.active, true)).orderBy(asc(schema.department.name)),
    db.select({id: schema.organization.id, name: sql<string>`coalesce(${schema.organization.displayName}, ${schema.organization.legalName})`, kind: schema.organization.kind}).from(schema.organization).orderBy(asc(schema.organization.legalName)),
    db.select({role: u.role, n: count()}).from(u).groupBy(u.role),
  ]);
  const rc = new Map(roleCounts.map((r) => [r.role, r.n]));

  const opts: ScopeOptions = {
    roles: ROLES.filter((r) => r !== 'PUBLIC').map((r) => ({value: r, label: ROLE_LABELS[r].label})),
    departments: depts.map((d) => ({value: d.id, label: d.name})),
    corporates: orgs.filter((o) => o.kind === 'CORPORATE').map((o) => ({value: o.id, label: o.name})),
    agencies: orgs.filter((o) => o.kind === 'IMPLEMENTING_AGENCY').map((o) => ({value: o.id, label: o.name})),
  };
  const fields: FilterField[] = [
    {key: 'q', label: 'Search', type: 'text', placeholder: 'Name, email, designation'},
    {key: 'role', label: 'Role', type: 'multi', width: 240, options: ROLES.filter((r) => r !== 'PUBLIC').map((r) => ({value: r, label: ROLE_LABELS[r].label, count: rc.get(r) ?? 0}))},
    {key: 'active', label: 'Status', type: 'select', options: [{value: 'yes', label: 'Active'}, {value: 'no', label: 'Deactivated'}]},
    {key: 'department', label: 'Department', type: 'select', width: 240, options: opts.departments},
    {key: 'organization', label: 'Organization', type: 'select', width: 240, options: orgs.map((o) => ({value: o.id, label: o.name}))},
  ];

  return (
    <Layout
      height="auto"
      contentWidth={1280}
      content={
        <LayoutContent padding={6}>
          <VStack gap={5}>
            <PageHeader
              title="Users and roles"
              description="Create accounts, assign roles and scope, reset passwords and deactivate access. Every change is audited. Administrators manage access but hold no approval authority."
              breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Users'}]}
              actions={
                <HStack gap={2}>
                  <Button href="/admin/users/roles" label="Permission matrix" />
                  <CreateUserButton opts={opts} />
                </HStack>
              }
            />
            <UrlFilters fields={fields} resultCount={n} resultLabel="users" />
            <Card padding={0}>
              {rows.length === 0 ? (
                <EmptyState title="No users match" description="Clear a filter to see more accounts." />
              ) : (
                <Table density="compact" hasHover>
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Name</TableHeaderCell>
                      <TableHeaderCell>Role</TableHeaderCell>
                      <TableHeaderCell>Scope</TableHeaderCell>
                      <TableHeaderCell>Status</TableHeaderCell>
                      <TableHeaderCell>Last sign-in</TableHeaderCell>
                      <TableHeaderCell>{null}</TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell>
                          <VStack gap={0}>
                            <Text weight="semibold">
                              {r.name}
                              {r.id === actor.id ? ' (you)' : ''}
                            </Text>
                            <Text type="supporting" size="sm">
                              {r.email}
                              {r.designation ? ` · ${r.designation}` : ''}
                            </Text>
                          </VStack>
                        </TableCell>
                        <TableCell>
                          <Badge label={ROLE_LABELS[r.role].label} variant={r.role === 'SYSTEM_ADMIN' ? 'purple' : r.role === 'COMPETENT_AUTHORITY' || r.role === 'DISTRICT_CSR_NODAL_OFFICER' ? 'blue' : 'neutral'} />
                        </TableCell>
                        <TableCell>
                          <Text size="sm">{r.deptName ?? r.orgName ?? 'District-wide'}</Text>
                        </TableCell>
                        <TableCell>{r.isActive ? <Badge label="Active" variant="green" /> : <Badge label="Deactivated" variant="red" />}</TableCell>
                        <TableCell>
                          <Text size="sm" type="supporting">
                            {r.lastLoginAt ? formatDateTime(r.lastLoginAt) : 'Never'}
                          </Text>
                        </TableCell>
                        <TableCell>
                          <UserRowActions user={{id: r.id, name: r.name, email: r.email, role: r.role, isActive: r.isActive, departmentId: r.departmentId, organizationId: r.organizationId}} opts={opts} isSelf={r.id === actor.id} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Card>
            <UrlPagination page={page} pageSize={PAGE_SIZE} total={n} />
          </VStack>
        </LayoutContent>
      }
    />
  );
}
