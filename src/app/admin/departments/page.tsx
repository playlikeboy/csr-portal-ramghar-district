import type {Metadata} from 'next';
import {asc, count, eq, isNull, and} from 'drizzle-orm';
import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Text} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {Link} from '@astryxdesign/core/Link';
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {requirePageActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {PageHeader} from '@/components/ui/common';
import {DepartmentEditor} from '@/components/reports/master-data';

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
    <Layout
      height="auto"
      contentWidth={1280}
      content={
        <LayoutContent padding={6}>
          <VStack gap={5}>
            <PageHeader
              title="Departments"
              description="Line departments that submit and review CSR proposals. Deactivate instead of deleting: past projects keep their department."
              breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Departments'}]}
              actions={<DepartmentEditor triggerLabel="Add department" triggerVariant="primary" />}
            />
            <Card padding={0}>
              <Table density="compact" hasHover>
                <TableHeader>
                  <TableRow>
                    <TableHeaderCell>Department</TableHeaderCell>
                    <TableHeaderCell>Code</TableHeaderCell>
                    <TableHeaderCell>Projects</TableHeaderCell>
                    <TableHeaderCell>Active users</TableHeaderCell>
                    <TableHeaderCell>Status</TableHeaderCell>
                    <TableHeaderCell>{null}</TableHeaderCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {depts.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell>
                        <VStack gap={0}>
                          <Text weight="semibold">{d.name}</Text>
                          {d.description ? (
                            <Text size="sm" type="supporting" maxLines={1}>
                              {d.description}
                            </Text>
                          ) : null}
                        </VStack>
                      </TableCell>
                      <TableCell>
                        <Text size="sm">{[d.shortName, d.officialCode].filter(Boolean).join(' · ') || '—'}</Text>
                      </TableCell>
                      <TableCell>
                        <Link href={`/admin/analytics?dim=department&path=${d.id}`}>{pc.get(d.id) ?? 0}</Link>
                      </TableCell>
                      <TableCell>
                        <Link href={`/admin/users?department=${d.id}`}>{uc.get(d.id) ?? 0}</Link>
                      </TableCell>
                      <TableCell>{d.active ? <Badge label="Active" variant="green" /> : <Badge label="Inactive" variant="neutral" />}</TableCell>
                      <TableCell>
                        <HStack hAlign="end">
                          <DepartmentEditor value={{id: d.id, name: d.name, shortName: d.shortName, officialCode: d.officialCode, description: d.description, active: d.active}} />
                        </HStack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </VStack>
        </LayoutContent>
      }
    />
  );
}
