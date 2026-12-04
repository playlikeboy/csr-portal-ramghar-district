import {VisuallyHidden} from '@astryxdesign/core/VisuallyHidden';
import type {Metadata} from 'next';
import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {VStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Text} from '@astryxdesign/core/Text';
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {requirePageActor} from '@/server/authz';
import {PERMISSIONS, ROLE_LABELS, ROLE_PERMISSIONS, type Permission} from '@/server/rbac';
import {ROLES} from '@/server/db/schema';
import {PageHeader} from '@/components/ui/common';

export const metadata: Metadata = {title: 'Permission matrix'};

export default async function RolesPage() {
  await requirePageActor({workspace: 'admin', permission: 'user.manage', next: '/admin/users/roles'});
  const perms = Object.keys(PERMISSIONS) as Permission[];
  const roles = ROLES.filter((r) => r !== 'PUBLIC');
  return (
    <Layout
      height="auto"
      contentWidth={1440}
      content={
        <LayoutContent padding={6}>
          <VStack gap={5}>
            <PageHeader
              title="Permission matrix"
              description="What each role may do. Permissions are enforced on the server for every page, action and download; hiding a button is never the only control. This matrix is generated from the code that enforces it."
              breadcrumbs={[{label: 'Users', href: '/admin/users'}, {label: 'Permission matrix'}]}
            />
            <Card padding={0}>
              <Table density="compact" dividers="grid" hasHover>
                <TableHeader>
                  <TableRow>
                    <TableHeaderCell>Permission</TableHeaderCell>
                    {roles.map((r) => (
                      <TableHeaderCell key={r}>{ROLE_LABELS[r].label}</TableHeaderCell>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {perms.map((p) => (
                    <TableRow key={p}>
                      <TableCell>
                        <VStack gap={0}>
                          <Text size="sm" weight="semibold">
                            {PERMISSIONS[p]}
                          </Text>
                          <Text size="sm" type="supporting">
                            {p}
                          </Text>
                        </VStack>
                      </TableCell>
                      {roles.map((r) => (
                        <TableCell key={r}>{ROLE_PERMISSIONS[r].includes(p) ? <Text color="accent" weight="bold">✓<VisuallyHidden> Allowed</VisuallyHidden></Text> : <Text color="disabled">·</Text>}</TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
            <Card variant="muted">
              <VStack gap={2}>
                {roles.map((r) => (
                  <Text key={r} size="sm">
                    <Text weight="semibold">{ROLE_LABELS[r].label}:</Text> {ROLE_LABELS[r].description}
                  </Text>
                ))}
              </VStack>
            </Card>
          </VStack>
        </LayoutContent>
      }
    />
  );
}
