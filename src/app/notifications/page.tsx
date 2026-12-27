import type {Metadata} from 'next';
import {and, count, desc, eq, isNull, type SQL} from 'drizzle-orm';
import {ButtonLink} from '@/components/base/buttons/button';
import {Chip, type ChipColor} from '@/components/base/badges/chip';
import {StatusDot} from '@/components/base/badges/status-dot';
import {requirePageActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {NOTIFICATION_EVENTS, type NotificationEvent} from '@/server/notifications';
import {isEmailConfigured} from '@/server/email';
import {WorkspaceLayout} from '@/components/shell/workspace-layout';
import {AlertBanner, EmptyStateCard, PageHeader, SurfaceCard} from '@/components/ui/common';
import {formatDateTime} from '@/lib/format';
import {workspaceForRole} from './role-workspace';
import {MarkReadButton, NotificationFilters} from './notification-controls';
import {Paginator} from '@/components/partners/paginator';
import {parsePage} from '@/lib/paginate';

export const metadata: Metadata = {title: 'Notifications'};

const EMAIL_STATUS: Record<string, {label: string; color: ChipColor}> = {
  NOT_APPLICABLE: {label: 'In-app only', color: 'neutral'},
  NOT_CONFIGURED: {label: 'Email not configured — not sent', color: 'neutral'},
  QUEUED: {label: 'Email queued', color: 'blue'},
  SENT: {label: 'Email sent', color: 'lime'},
  FAILED: {label: 'Email failed', color: 'rose'},
};

const PAGE_SIZE = 20;

export default async function NotificationsPage({searchParams}: {searchParams: Promise<{view?: string; type?: string; page?: string}>}) {
  const actor = await requirePageActor({next: '/notifications'});
  const sp = await searchParams;
  const view = sp.view === 'unread' ? 'unread' : 'all';
  const type = sp.type && sp.type in NOTIFICATION_EVENTS ? (sp.type as NotificationEvent) : 'ALL';
  const page = parsePage(sp.page);
  const ws = workspaceForRole(actor.role);

  const conds: SQL[] = [eq(schema.notification.userId, actor.id)];
  if (view === 'unread') conds.push(isNull(schema.notification.readAt));
  if (type !== 'ALL') conds.push(eq(schema.notification.eventType, type));
  const db = getDb();
  const where = and(...conds);
  const [[totalRow], [unread]] = await Promise.all([
    db.select({n: count()}).from(schema.notification).where(where),
    db
      .select({n: count()})
      .from(schema.notification)
      .where(and(eq(schema.notification.userId, actor.id), isNull(schema.notification.readAt))),
  ]);
  const total = totalRow?.n ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE) || 1);
  const currentPage = Math.min(page, totalPages);
  const rows = await db
    .select()
    .from(schema.notification)
    .where(where)
    .orderBy(desc(schema.notification.createdAt))
    .limit(PAGE_SIZE)
    .offset((currentPage - 1) * PAGE_SIZE);

  return (
    <WorkspaceLayout workspace={ws.workspace} workspaceLabel={ws.label} nav={ws.nav}>
      <PageHeader title="Notifications" description="Updates about proposals, decisions, partner interest, milestones and reports that involve you." />
      {!isEmailConfigured() ? (
        <AlertBanner
          tone="info"
          title="Email delivery is not configured"
          description="Notifications are shown here in the portal. No email has been sent for them until the district configures an email provider."
        />
      ) : null}
      <NotificationFilters
        view={view}
        type={type}
        unreadCount={unread?.n ?? 0}
        eventOptions={Object.entries(NOTIFICATION_EVENTS).map(([value, label]) => ({value, label}))}
      />
      {rows.length === 0 ? (
        <EmptyStateCard
          title={view === 'unread' ? 'You’re all caught up' : 'No notifications yet'}
          description="When something needs your attention, it will appear here."
        />
      ) : (
        <SurfaceCard padding="none">
          <ul className="divide-y divide-separator-border">
            {rows.map((n) => {
              const es = EMAIL_STATUS[n.emailStatus] ?? EMAIL_STATUS.NOT_APPLICABLE;
              return (
                <li key={n.id} className="flex flex-wrap items-start justify-between gap-4 p-4 sm:p-5">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div className="pt-1.5">
                      <StatusDot color={n.readAt ? 'indigo' : 'green'} halo={!n.readAt} />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className={n.readAt ? 'text-body-regular text-text-primary' : 'text-body-medium font-semibold text-text-primary'}>
                        {n.title}
                      </div>
                      {n.body ? <p className="text-body-2-regular text-text-secondary">{n.body}</p> : null}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="text-caption-1-regular text-text-tertiary">{formatDateTime(n.createdAt)}</span>
                        <Chip variant="caption" color="neutral">
                          {NOTIFICATION_EVENTS[n.eventType as NotificationEvent] ?? n.eventType}
                        </Chip>
                        <Chip variant="caption" color={es.color}>
                          {es.label}
                        </Chip>
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {n.href ? (
                      <ButtonLink href={n.href} size="small" variant="secondary">
                        Open
                      </ButtonLink>
                    ) : null}
                    {!n.readAt ? <MarkReadButton id={n.id} /> : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </SurfaceCard>
      )}
      <Paginator page={currentPage} totalItems={total} pageSize={PAGE_SIZE} />
    </WorkspaceLayout>
  );
}
