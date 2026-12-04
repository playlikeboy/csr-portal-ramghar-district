import type {Metadata} from 'next';
import {and, count, desc, eq, isNull, type SQL} from 'drizzle-orm';
import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {List, ListItem} from '@astryxdesign/core/List';
import {Text} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {StatusDot} from '@astryxdesign/core/StatusDot';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Banner} from '@astryxdesign/core/Banner';
import {requirePageActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {NOTIFICATION_EVENTS, type NotificationEvent} from '@/server/notifications';
import {isEmailConfigured} from '@/server/email';
import {WorkspaceLayout} from '@/components/shell/workspace-layout';
import {PageHeader} from '@/components/ui/common';
import {formatDateTime} from '@/lib/format';
import {workspaceForRole} from './role-workspace';
import {MarkReadButton, NotificationFilters} from './notification-controls';

export const metadata: Metadata = {title: 'Notifications'};

const EMAIL_STATUS: Record<string, {label: string; variant: 'neutral' | 'success' | 'error' | 'info'}> = {
  NOT_APPLICABLE: {label: 'In-app only', variant: 'neutral'},
  NOT_CONFIGURED: {label: 'Email not configured — not sent', variant: 'neutral'},
  QUEUED: {label: 'Email queued', variant: 'info'},
  SENT: {label: 'Email sent', variant: 'success'},
  FAILED: {label: 'Email failed', variant: 'error'},
};

export default async function NotificationsPage({searchParams}: {searchParams: Promise<{view?: string; type?: string}>}) {
  const actor = await requirePageActor({next: '/notifications'});
  const sp = await searchParams;
  const view = sp.view === 'unread' ? 'unread' : 'all';
  const type = sp.type && sp.type in NOTIFICATION_EVENTS ? (sp.type as NotificationEvent) : 'ALL';
  const ws = workspaceForRole(actor.role);

  const conds: SQL[] = [eq(schema.notification.userId, actor.id)];
  if (view === 'unread') conds.push(isNull(schema.notification.readAt));
  if (type !== 'ALL') conds.push(eq(schema.notification.eventType, type));
  const db = getDb();
  const [rows, [unread]] = await Promise.all([
    db
      .select()
      .from(schema.notification)
      .where(and(...conds))
      .orderBy(desc(schema.notification.createdAt))
      .limit(200),
    db
      .select({n: count()})
      .from(schema.notification)
      .where(and(eq(schema.notification.userId, actor.id), isNull(schema.notification.readAt))),
  ]);

  return (
    <WorkspaceLayout workspace={ws.workspace} workspaceLabel={ws.label} nav={ws.nav}>
      <Layout
        height="auto"
        contentWidth={960}
        content={
          <LayoutContent padding={6}>
            <VStack gap={5}>
              <PageHeader title="Notifications" description="Updates about proposals, decisions, partner interest, milestones and reports that involve you." />
              {!isEmailConfigured() ? (
                <Banner status="info" title="Email delivery is not configured" description="Notifications are shown here in the portal. No email has been sent for them until the district configures an email provider." />
              ) : null}
              <NotificationFilters
                view={view}
                type={type}
                unreadCount={unread?.n ?? 0}
                eventOptions={Object.entries(NOTIFICATION_EVENTS).map(([value, label]) => ({value, label}))}
              />
              <Card padding={0}>
                {rows.length === 0 ? (
                  <EmptyState title={view === 'unread' ? 'You’re all caught up' : 'No notifications yet'} description="When something needs your attention, it will appear here." />
                ) : (
                  <List hasDividers density="spacious">
                    {rows.map((n) => {
                      const es = EMAIL_STATUS[n.emailStatus] ?? EMAIL_STATUS.NOT_APPLICABLE;
                      return (
                        <ListItem
                          key={n.id}
                          align="start"
                          startContent={<StatusDot variant={n.readAt ? 'neutral' : 'accent'} label={n.readAt ? 'Read' : 'Unread'} />}
                          label={<Text weight={n.readAt ? 'normal' : 'semibold'}>{n.title}</Text>}
                          description={
                            <VStack gap={1}>
                              {n.body ? <Text type="supporting">{n.body}</Text> : null}
                              <HStack gap={2} wrap="wrap" vAlign="center">
                                <Text type="supporting" size="sm">
                                  {formatDateTime(n.createdAt)}
                                </Text>
                                <Badge label={NOTIFICATION_EVENTS[n.eventType as NotificationEvent] ?? n.eventType} />
                                <Badge variant={es.variant} label={es.label} />
                              </HStack>
                            </VStack>
                          }
                          endContent={
                            <HStack gap={1}>
                              {n.href ? <Button size="sm" href={n.href} label="Open" /> : null}
                              {!n.readAt ? <MarkReadButton id={n.id} /> : null}
                            </HStack>
                          }
                        />
                      );
                    })}
                  </List>
                )}
              </Card>
            </VStack>
          </LayoutContent>
        }
      />
    </WorkspaceLayout>
  );
}
