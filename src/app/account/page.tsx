import type {Metadata} from 'next';
import {headers} from 'next/headers';
import {eq} from 'drizzle-orm';
import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {VStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {Text} from '@astryxdesign/core/Text';
import {Heading} from '@astryxdesign/core/Heading';
import {requirePageActor} from '@/server/authz';
import {getAuth} from '@/server/auth';
import {getDb, schema} from '@/server/db';
import {ROLE_LABELS} from '@/server/rbac';
import {WorkspaceLayout} from '@/components/shell/workspace-layout';
import {PageHeader} from '@/components/ui/common';
import {formatDateTime} from '@/lib/format';
import {workspaceForRole} from '../notifications/role-workspace';
import {GuideCard, PasswordForm, ProfileForm, SessionsCard} from './account-forms';

export const metadata: Metadata = {title: 'My account'};

export default async function AccountPage() {
  const actor = await requirePageActor({next: '/account'});
  const ws = workspaceForRole(actor.role);
  const db = getDb();
  const [u] = await db.select().from(schema.user).where(eq(schema.user.id, actor.id));
  const [dept] = actor.departmentId ? await db.select({name: schema.department.name}).from(schema.department).where(eq(schema.department.id, actor.departmentId)) : [];
  const [org] = actor.organizationId
    ? await db.select({name: schema.organization.legalName}).from(schema.organization).where(eq(schema.organization.id, actor.organizationId))
    : [];
  const session = await getAuth().api.getSession({headers: await headers()});

  return (
    <WorkspaceLayout workspace={ws.workspace} workspaceLabel={ws.label} nav={ws.nav}>
      <Layout
        height="auto"
        contentWidth={1080}
        content={
          <LayoutContent padding={6}>
            <VStack gap={5}>
              <PageHeader title="My account" description="Your profile, password and signed-in devices." />
              <Grid columns={{minWidth: 340, repeat: 'fit'}} gap={4} align="start">
                <VStack gap={4}>
                  <Card>
                    <VStack gap={3}>
                      <Heading level={2}>Access</Heading>
                      <MetadataList>
                        <MetadataListItem label="Email">{actor.email}</MetadataListItem>
                        <MetadataListItem label="Role">
                          <VStack gap={0.5}>
                            <Text weight="semibold">{ROLE_LABELS[actor.role].label}</Text>
                            <Text type="supporting">{ROLE_LABELS[actor.role].description}</Text>
                          </VStack>
                        </MetadataListItem>
                        {dept ? <MetadataListItem label="Department">{dept.name}</MetadataListItem> : null}
                        {org ? <MetadataListItem label="Organization">{org.name}</MetadataListItem> : null}
                        <MetadataListItem label="Last sign-in">{formatDateTime(u?.lastLoginAt ?? null)}</MetadataListItem>
                      </MetadataList>
                      <Text type="supporting" size="sm">
                        Your role, department and organization are set by the district team. Contact them if these are wrong.
                      </Text>
                    </VStack>
                  </Card>
                  <ProfileForm initial={{name: u?.name ?? actor.name, designation: u?.designation ?? null, phone: u?.phone ?? null}} />
                  <GuideCard />
                </VStack>
                <VStack gap={4}>
                  <PasswordForm />
                  <SessionsCard currentToken={session?.session.token ?? null} />
                </VStack>
              </Grid>
            </VStack>
          </LayoutContent>
        }
      />
    </WorkspaceLayout>
  );
}
