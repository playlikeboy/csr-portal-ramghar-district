import type {Metadata} from 'next';
import Link from 'next/link';
import {and, asc, count, eq, isNull} from 'drizzle-orm';
import {DepartmentEditor} from '@/components/reports/master-data';
import {PageHeader, SurfaceCard, ToneChip} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {requirePageActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';

export const metadata: Metadata = {title: 'Departments'};

export default async function DepartmentsPage() {
  await requirePageActor({workspace: 'admin', permission: 'master.manage', next: '/admin/departments'});
  const db = getDb();
  const [depts, projects, users] = await Promise.all([
    db.select().from(schema.department).orderBy(asc(schema.department.name)),
    db.select({id: schema.project.departmentId, n: count()}).from(schema.project).where(isNull(schema.project.deletedAt)).groupBy(schema.project.departmentId),
    db.select({id: schema.user.departmentId, n: count()}).from(schema.user).where(and(eq(schema.user.isActive, true))).groupBy(schema.user.departmentId),
  ]);
  const pc = new Map(projects.map((p) => [p.id, p.n]));
  const uc = new Map(users.map((u) => [u.id, u.n]));

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader
        title="Departments"
        description="Line departments that submit and review CSR proposals. Deactivate instead of deleting: past projects keep their department."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Departments'}]}
        actions={<DepartmentEditor triggerLabel="Add department" triggerVariant="primary" />}
      />
      <SurfaceCard padding="none">
        <SimpleTable headers={['Department', 'Code', 'Projects', 'Active users', 'Status', 'Actions']}>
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
                <DepartmentEditor
                  value={{id: d.id, name: d.name, shortName: d.shortName, officialCode: d.officialCode, description: d.description, active: d.active}}
                />
              </SimpleCell>
            </SimpleRow>
          ))}
        </SimpleTable>
      </SurfaceCard>
    </div>
  );
}
