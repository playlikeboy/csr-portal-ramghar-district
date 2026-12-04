import type {Metadata} from 'next';
import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {VStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Text} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {Link} from '@astryxdesign/core/Link';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {requirePageActor} from '@/server/authz';
import {ROLE_LABELS} from '@/server/rbac';
import {ROLES} from '@/server/db/schema';
import {auditFacets, parseAuditFilters, queryAuditEvents} from '@/server/services/reports';
import {PageHeader} from '@/components/ui/common';
import {UrlFilters, type FilterField} from '@/components/reports/url-filters';
import {ExportButtons} from '@/components/reports/export-buttons';
import {AuditDetailButton} from '@/components/reports/audit-detail';
import {UrlPagination} from '@/components/admin/url-pagination';

export const metadata: Metadata = {title: 'Audit trail'};

const tone = (action: string) => (/reject|deactivate|delete|terminate|return/.test(action) ? 'red' : /approve|verify|publish|create|activate/.test(action) ? 'green' : /role|password|settings/.test(action) ? 'purple' : 'neutral');

export default async function AuditLogsPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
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
    <Layout
      height="auto"
      contentWidth={1360}
      content={
        <LayoutContent padding={6}>
          <VStack gap={5}>
            <PageHeader
              title="Audit trail"
              description="Append-only record of every decision, change, sign-in-sensitive action and download. Entries cannot be edited or deleted from the application."
              breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Audit trail'}]}
              actions={<ExportButtons endpoint="/api/reports/audit" formats={['csv', 'xlsx', 'pdf']} />}
            />
            <UrlFilters fields={fields} resultCount={total} resultLabel="events" />
            <Card padding={0}>
              {rows.length === 0 ? (
                <EmptyState title="No events match" description="Widen the date range or clear a filter." />
              ) : (
                <Table density="compact" hasHover textOverflow="truncate">
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Time (UTC)</TableHeaderCell>
                      <TableHeaderCell>Actor</TableHeaderCell>
                      <TableHeaderCell>Action</TableHeaderCell>
                      <TableHeaderCell>Target</TableHeaderCell>
                      <TableHeaderCell>Summary</TableHeaderCell>
                      <TableHeaderCell>{null}</TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map(({ev, actorName, actorEmail}) => {
                      const time = ev.createdAt.toISOString().replace('T', ' ').slice(0, 19);
                      return (
                        <TableRow key={ev.id}>
                          <TableCell>
                            <Text size="sm" hasTabularNumbers>
                              {time}
                            </Text>
                          </TableCell>
                          <TableCell>
                            <VStack gap={0}>
                              {ev.actorUserId ? <Link href={`/admin/audit-logs?actor=${ev.actorUserId}`}>{actorName ?? ev.actorUserId}</Link> : <Text size="sm">System</Text>}
                              <Text size="sm" type="supporting">
                                {ev.actorRole ? ROLE_LABELS[ev.actorRole].label : ''}
                              </Text>
                            </VStack>
                          </TableCell>
                          <TableCell>
                            <Badge label={ev.action} variant={tone(ev.action)} />
                          </TableCell>
                          <TableCell>
                            <Link href={`/admin/audit-logs?targetType=${ev.targetType}${ev.targetId ? `&targetId=${encodeURIComponent(ev.targetId)}` : ''}`}>
                              {ev.targetType}
                              {ev.targetId ? ` · ${ev.targetId.slice(0, 8)}` : ''}
                            </Link>
                          </TableCell>
                          <TableCell>
                            <Text size="sm">{ev.summary ?? '—'}</Text>
                          </TableCell>
                          <TableCell>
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
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </Card>
            <UrlPagination page={f.page} pageSize={pageSize} total={total} />
          </VStack>
        </LayoutContent>
      }
    />
  );
}
