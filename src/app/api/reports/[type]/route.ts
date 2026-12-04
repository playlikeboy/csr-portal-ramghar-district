import {NextResponse} from 'next/server';
import {requireActor} from '@/server/authz';
import {audit} from '@/server/audit';
import {toActionError} from '@/server/action';
import {parseAnalyticsFilters} from '@/server/services/analytics';
import {buildReport, isExportFormat, isReportType, renderReport, REPORT_TYPES} from '@/server/services/reports';

/** GET /api/reports/<type>?format=pdf|csv|xlsx&<analytics filters> — authorized, audited report export. */
export async function GET(req: Request, {params}: {params: Promise<{type: string}>}) {
  try {
    const {type} = await params;
    if (!isReportType(type)) return NextResponse.json({ok: false, error: 'Unknown report type.'}, {status: 404});
    const actor = await requireActor('report.generate');
    const url = new URL(req.url);
    const format = url.searchParams.get('format') ?? 'pdf';
    if (!isExportFormat(format)) return NextResponse.json({ok: false, error: 'Format must be pdf, csv or xlsx.'}, {status: 400});
    const filters = parseAnalyticsFilters(Object.fromEntries(url.searchParams));
    // Department roles can only ever export their own department's records, whatever the URL says.
    if (actor.role === 'DEPARTMENT_SUBMITTER' || actor.role === 'DEPARTMENT_REVIEWER') {
      if (!actor.departmentId) return NextResponse.json({ok: false, error: 'Your account is not linked to a department.'}, {status: 403});
      filters.department = [actor.departmentId];
    }
    const table = await buildReport(type, filters);
    await audit(actor, {action: 'report.generate', targetType: 'report', targetId: type, summary: `${REPORT_TYPES[type].title} (${format.toUpperCase()}) — ${table.filtersText}`});
    return renderReport(table, format, `ramgarh-csr-${type}`);
  } catch (err) {
    const status = (err as {status?: number}).status ?? 500;
    return NextResponse.json(toActionError(err), {status});
  }
}
