import type {Metadata} from 'next';
import Link from 'next/link';
import {UrlPagination} from '@/components/admin/url-pagination';
import {AuditDetailButton} from '@/components/reports/audit-detail';
import {ExportButtons} from '@/components/reports/export-buttons';
import {UrlFilters, type FilterField} from '@/components/reports/url-filters';
import {EmptyStateCard, PageHeader, SurfaceCard, ToneChip} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {requirePageActor} from '@/server/authz';
import {ROLES} from '@/server/db/schema';
import {ROLE_LABELS} from '@/server/rbac';
import {auditFacets, parseAuditFilters, queryAuditEvents} from '@/server/services/reports';

export const metadata: Metadata = {title: 'Audit trail'};

const tone = (action: string) =>
  /reject|deactivate|delete|terminate|return/.test(action)
    ? 'red'
    : /approve|verify|publish|create|activate/.test(action)
      ? 'green'
      : /role|password|settings/.test(action)
        ? 'purple'
        : 'neutral';

export default async function AuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePageActor({workspace: 'admin', permission: 'audit.view', next: '/admin/audit-logs'});
  const f = parseAuditFilters(await searchParams);
  const [{rows, total, pageSize}, facets] = await Promise.all([queryAuditEvents(f, {limit: 40}), auditFacets()]);
  const fields: FilterField[] = [
    {key: 'q', label: 'Search', type: 'text', placeholder: 'Summary, action, target id'},
    {key: 'actor', label: 'Actor', type: 'select', width: 240, options: facets.actors.map((a) => ({value: a.id, label: `${a.name} (${a.email})`}))},
    {key: 'role', label: 'Role', type: 'select', width: 220, options: ROLES.filter((r) => r !== 'PUBLIC').map((r) => ({value: r, label: ROLE_LABELS[r].label}))},
    {key: 'action', label: 'Action', type: 'select', width: 240, options: facets.actions.map((a) => ({value: a, label: a.endsWith('.') ? `${a}* (all)` : a}))},
    {key: 'targetType', label: 'Target type', type: 'select', options: facets.targetTypes.map((t) => ({value: t, label: t}))},
    {key: 'targetId', label: 'Target id', type: 'text', width: 200},
    {key: 'from', label: 'From', type: 'date'},
    {key: 'to', label: 'To', type: 'date'},
  ];

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-[1360px] flex-col gap-5">
      <PageHeader
        title="Audit trail"
        description="Append-only record of every decision, change, sign-in-sensitive action and download. Entries cannot be edited or deleted from the application."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Audit trail'}]}
        actions={<ExportButtons endpoint="/api/reports/audit" formats={['csv', 'xlsx', 'pdf']} />}
      />

      <UrlFilters fields={fields} resultCount={total} resultLabel="events" />

      <SurfaceCard padding="none" className="min-w-0 overflow-hidden">
        {rows.length === 0 ? (
          <div className="p-4">
            <EmptyStateCard title="No events match" description="Widen the date range or clear a filter." />
          </div>
        ) : (
          <div className="min-w-0 overflow-x-auto">
          <SimpleTable headers={['Time (UTC)', 'Actor', 'Action', 'Target', 'Summary', 'Details']}>
            {rows.map(({ev, actorName, actorEmail}) => {
              const time = ev.createdAt.toISOString().replace('T', ' ').slice(0, 19);
              return (
                <SimpleRow key={ev.id}>
                  <SimpleCell className="whitespace-nowrap font-mono text-caption-1-regular tabular-nums">{time}</SimpleCell>
                  <SimpleCell>
                    <div className="flex flex-col">
                      {ev.actorUserId ? (
                        <Link href={`/admin/audit-logs?actor=${ev.actorUserId}`} className="text-body-2-medium text-text-brand hover:underline">
                          {actorName ?? ev.actorUserId}
                        </Link>
                      ) : (
                        <span className="text-body-2-regular text-text-primary">System</span>
                      )}
                      <span className="text-caption-1-regular text-text-secondary">
                        {ev.actorRole ? ROLE_LABELS[ev.actorRole].label : ''}
                      </span>
                    </div>
                  </SimpleCell>
                  <SimpleCell>
                    <ToneChip label={ev.action} tone={tone(ev.action)} />
                  </SimpleCell>
                  <SimpleCell>
                    <Link
                      href={`/admin/audit-logs?targetType=${ev.targetType}${ev.targetId ? `&targetId=${encodeURIComponent(ev.targetId)}` : ''}`}
                      className="text-body-2-medium text-text-brand hover:underline"
                    >
                      {ev.targetType}
                      {ev.targetId ? ` · ${ev.targetId.slice(0, 8)}` : ''}
                    </Link>
                  </SimpleCell>
                  <SimpleCell className="max-w-sm truncate text-body-2-regular text-text-secondary">{ev.summary ?? '—'}</SimpleCell>
                  <SimpleCell align="end">
                    <AuditDetailButton
                      ev={{
                        id: ev.id,
                        time,
                        actor: actorName ? `${actorName} <${actorEmail}>` : (ev.actorUserId ?? 'System'),
                        actorId: ev.actorUserId,
                        role: ev.actorRole ? ROLE_LABELS[ev.actorRole].label : null,
                        action: ev.action,
                        targetType: ev.targetType,
                        targetId: ev.targetId,
                        summary: ev.summary,
                        ip: ev.ipAddress,
                        userAgent: ev.userAgent,
                        before: ev.beforeData ? JSON.stringify(ev.beforeData, null, 2) : null,
                        after: ev.afterData ? JSON.stringify(ev.afterData, null, 2) : null,
                      }}
                    />
                  </SimpleCell>
                </SimpleRow>
              );
            })}
          </SimpleTable>
          </div>
        )}
      </SurfaceCard>

      <UrlPagination page={f.page} pageSize={pageSize} total={total} />
    </div>
  );
}
