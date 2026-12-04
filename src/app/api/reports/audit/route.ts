import {NextResponse} from 'next/server';
import {requireActor} from '@/server/authz';
import {audit} from '@/server/audit';
import {toActionError} from '@/server/action';
import {isExportFormat, makeTable, parseAuditFilters, queryAuditEvents, renderReport} from '@/server/services/reports';

/** Audit trail export (audit.view). Before/after data is included in CSV/XLSX only. */
export async function GET(req: Request) {
  try {
    const actor = await requireActor('audit.view');
    const url = new URL(req.url);
    const format = url.searchParams.get('format') ?? 'csv';
    if (!isExportFormat(format)) return NextResponse.json({ok: false, error: 'Format must be pdf, csv or xlsx.'}, {status: 400});
    const f = parseAuditFilters(Object.fromEntries(url.searchParams));
    f.page = 1;
    const {rows, total} = await queryAuditEvents(f, {limit: 10000});
    const chips = Object.entries(f).filter(([k, v]) => k !== 'page' && v).map(([k, v]) => `${k}: ${v}`);
    const table = makeTable({
      title: 'Audit trail export',
      description: `Append-only record of administrative and workflow actions. ${total} events match.`,
      filtersText: chips.length ? chips.join(' · ') : 'All events',
      hasDemoData: false,
      columns: [
        {key: 'time', label: 'Time (UTC)', kind: 'text', width: 1.2},
        {key: 'actor', label: 'Actor', kind: 'text', width: 1.4},
        {key: 'role', label: 'Role', kind: 'text', width: 1.2},
        {key: 'action', label: 'Action', kind: 'text', width: 1.3},
        {key: 'target', label: 'Target', kind: 'text', width: 1.6},
        {key: 'summary', label: 'Summary', kind: 'text', width: 3},
        ...(format === 'pdf'
          ? []
          : [
              {key: 'ip', label: 'IP address', kind: 'text' as const},
              {key: 'before', label: 'Before', kind: 'text' as const},
              {key: 'after', label: 'After', kind: 'text' as const},
            ]),
      ],
      rows: rows.map(({ev, actorName, actorEmail}) => ({
        time: ev.createdAt.toISOString().replace('T', ' ').slice(0, 19),
        actor: actorName ? `${actorName} <${actorEmail}>` : (ev.actorUserId ?? 'System'),
        role: ev.actorRole ?? '',
        action: ev.action,
        target: `${ev.targetType}${ev.targetId ? `:${ev.targetId}` : ''}`,
        summary: ev.summary ?? '',
        ip: ev.ipAddress ?? '',
        before: ev.beforeData ? JSON.stringify(ev.beforeData) : '',
        after: ev.afterData ? JSON.stringify(ev.afterData) : '',
      })),
      notes: ['Audit events cannot be edited or deleted through the application.'],
    });
    await audit(actor, {action: 'audit.export', targetType: 'report', targetId: 'audit', summary: `Audit export (${format.toUpperCase()}, ${rows.length} rows)`});
    return renderReport(table, format, 'ramgarh-csr-audit');
  } catch (err) {
    const status = (err as {status?: number}).status ?? 500;
    return NextResponse.json(toActionError(err), {status});
  }
}
