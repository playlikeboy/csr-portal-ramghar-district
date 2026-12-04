import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Button} from '@astryxdesign/core/Button';
import {Text} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {Heading} from '@astryxdesign/core/Heading';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow} from '@astryxdesign/core/Table';
import {requirePageActor} from '@/server/authz';
import {ROLE_LABELS, ROLE_PERMISSIONS} from '@/server/rbac';
import {deptProfile} from '@/server/services/department';
import {PageHeader} from '@/components/ui/common';
import {formatDateTime} from '@/lib/format';

export const metadata = {title: 'Department profile'};

export default async function DepartmentProfilePage() {
  const actor = await requirePageActor({workspace: 'department'});
  const {dept, users} = await deptProfile(actor);
  const nodal = users.find((u) => u.id === dept?.nodalContactUserId);

  return (
    <Layout
      height="auto"
      contentWidth={1200}
      content={
        <LayoutContent padding={6}>
          <VStack gap={5}>
            <PageHeader
              title={dept?.name ?? 'Department'}
              description={dept?.description ?? 'Department profile, team and your account.'}
              breadcrumbs={[{label: 'Department', href: '/department/dashboard'}, {label: 'Profile'}]}
              actions={<Button href="/account" label="Manage my account" />}
            />
            <Grid columns={{minWidth: 320, repeat: 'fit'}} gap={4} align="start">
              <Card>
                <MetadataList title="Department">
                  <MetadataListItem label="Name">{dept?.name ?? '—'}</MetadataListItem>
                  <MetadataListItem label="Short name">{dept?.shortName ?? '—'}</MetadataListItem>
                  <MetadataListItem label="Official code">{dept?.officialCode ?? '—'}</MetadataListItem>
                  <MetadataListItem label="Nodal contact">{nodal ? `${nodal.name}${nodal.designation ? `, ${nodal.designation}` : ''}` : '—'}</MetadataListItem>
                  <MetadataListItem label="Status">{dept?.active === false ? 'Inactive' : 'Active'}</MetadataListItem>
                </MetadataList>
              </Card>
              <Card>
                <VStack gap={3}>
                  <MetadataList title="You">
                    <MetadataListItem label="Name">{actor.name}</MetadataListItem>
                    <MetadataListItem label="Email">{actor.email}</MetadataListItem>
                    <MetadataListItem label="Role">{ROLE_LABELS[actor.role].label}</MetadataListItem>
                  </MetadataList>
                  <Text type="supporting" size="sm">
                    {ROLE_LABELS[actor.role].description}
                  </Text>
                  <VStack gap={1}>
                    <Text weight="semibold" size="sm">
                      What you can do
                    </Text>
                    <HStack gap={1} wrap="wrap">
                      {ROLE_PERMISSIONS[actor.role].map((perm) => (
                        <Badge key={perm} label={perm} />
                      ))}
                    </HStack>
                  </VStack>
                </VStack>
              </Card>
            </Grid>
            <Card padding={0}>
              <VStack gap={0}>
                <Card variant="transparent">
                  <Heading level={2}>Department team</Heading>
                </Card>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Name</TableHeaderCell>
                      <TableHeaderCell>Designation</TableHeaderCell>
                      <TableHeaderCell>Role</TableHeaderCell>
                      <TableHeaderCell>Email</TableHeaderCell>
                      <TableHeaderCell>Last sign-in</TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((u) => (
                      <TableRow key={u.id}>
                        <TableCell>
                          <HStack gap={1} vAlign="center" wrap="wrap">
                            <Text>{u.name}</Text>
                            {u.id === actor.id ? <Badge variant="info" label="You" /> : null}
                            {!u.isActive ? <Badge label="Inactive" /> : null}
                          </HStack>
                        </TableCell>
                        <TableCell>{u.designation ?? '—'}</TableCell>
                        <TableCell>{ROLE_LABELS[u.role].label}</TableCell>
                        <TableCell>{u.email}</TableCell>
                        <TableCell>{u.lastLoginAt ? formatDateTime(u.lastLoginAt) : 'Never'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </VStack>
            </Card>
            <Text type="supporting" size="sm">
              Team members and roles are managed by the District CSR Cell administrator.
            </Text>
          </VStack>
        </LayoutContent>
      }
    />
  );
}
