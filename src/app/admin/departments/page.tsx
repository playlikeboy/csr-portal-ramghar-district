import type {Metadata} from 'next';
import Link from 'next/link';
import {asc, sql} from 'drizzle-orm';
import {DeleteDepartmentButton, DepartmentEditor} from '@/components/reports/master-data';
import {PageHeader, SurfaceCard, ToneChip} from '@/components/ui/common';
import {SimpleCell, SimpleRow} from '@/components/ui/simple-table';
import {PagedTable} from '@/components/ui/list-pagination';
import {requirePageActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';

export const metadata: Metadata = {title: 'Departments'};

export default async function DepartmentsPage() {
  await requirePageActor({workspace: 'admin', permission: 'master.manage', next: '/admin/departments'});
  const db = getDb();
  const [depts, projects, users] = await Promise.all([
    db.select().from(schema.department).orderBy(asc(schema.department.name)),
    db.select({id: schema.project.departmentId, n: sql<number>`count(*) filter (where ${schema.project.deletedAt} is null)`.mapWith(Number)}).from(schema.project).groupBy(schema.project.departmentId),
    db.select({id: schema.user.departmentId, n: sql<number>`count(*) filter (where ${schema.user.isActive})`.mapWith(Number)}).from(schema.user).groupBy(schema.user.departmentId),
  ]);
  // Deleted projects and closed logins still refer to their department, so it stays in these lists with a count of 0.
  const pc = new Map(projects.map((p) => [p.id, p.n]));
  const uc = new Map(users.map((u) => [u.id, u.n]));

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        title="Departments"
        description="Line departments that submit and review CSR proposals. One with projects or logins cannot be deleted, only switched to inactive."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Departments'}]}
        actions={
          <div className="flex max-w-full flex-wrap gap-2">
            <DepartmentEditor triggerLabel="Add department" triggerVariant="primary" />
          </div>
        }
      />
      <SurfaceCard padding="none" className="min-w-0">
        <div className="w-full min-w-0 overflow-x-auto">
        <PagedTable headers={['Department', 'Code', 'Projects', 'Active users', 'Status', 'Actions']} pageSize={20}>
          {depts.map((d) => (
            <SimpleRow key={d.id}>
              <SimpleCell>
                <div className="flex flex-col">
                  <span className="text-body-medium text-text-primary">{d.name}</span>
                  {d.description ? <span className="line-clamp-1 text-caption-1-regular text-text-secondary">{d.description}</span> : null}
                </div>
              </SimpleCell>
              <SimpleCell>{[d.shortName, d.officialCode].filter(Boolean).join(' · ') || '—'}</SimpleCell>
              <SimpleCell className="tabular-nums">
                <Link href={`/admin/analytics?dim=department&path=${d.id}`} className="text-text-brand hover:underline">
                  {pc.get(d.id) ?? 0}
                </Link>
              </SimpleCell>
              <SimpleCell className="tabular-nums">
                <Link href={`/admin/users?department=${d.id}`} className="text-text-brand hover:underline">
                  {uc.get(d.id) ?? 0}
                </Link>
              </SimpleCell>
              <SimpleCell>{d.active ? <ToneChip tone="green" label="Active" /> : <ToneChip tone="neutral" label="Inactive" />}</SimpleCell>
              <SimpleCell align="end">
                <div className="flex items-center justify-end gap-1.5">
                <DepartmentEditor
                  value={{id: d.id, name: d.name, shortName: d.shortName, officialCode: d.officialCode, description: d.description, active: d.active}}
                />
                {pc.has(d.id) || uc.has(d.id) ? null : <DeleteDepartmentButton id={d.id} name={d.name} />}
                </div>
              </SimpleCell>
            </SimpleRow>
          ))}
        </PagedTable>
        </div>
      </SurfaceCard>
    </div>
  );
}
