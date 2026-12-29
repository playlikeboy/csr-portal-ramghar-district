import {NextResponse} from 'next/server';
import {FUND_REPORT_PARTS, isFundReportPart, SUBMISSION_STATUSES} from '@/lib/fund-report-parts';
import {toActionError} from '@/server/action';
import {audit} from '@/server/audit';
import {requireActor} from '@/server/authz';
import {assertPermission} from '@/server/rbac';
import {buildFundReport} from '@/server/services/fund-report';
import {getFundDashboard} from '@/server/services/funds';
import {isExportFormat, renderReport} from '@/server/services/reports';

/** GET /api/reports/funds?part=ledger|sanctions|submissions|reconciliations&format=pdf|csv|xlsx&account=<id>&status=<status> */
export async function GET(req: Request) {
  try {
    const actor = await requireActor('fund.view');
    assertPermission(actor.role, 'report.generate');
    const query = new URL(req.url).searchParams;
    const part = query.get('part') ?? 'ledger';
    const format = query.get('format') ?? 'xlsx';
    if (!isFundReportPart(part)) return NextResponse.json({ok: false, error: 'Unknown report.'}, {status: 404});
    if (!isExportFormat(format)) return NextResponse.json({ok: false, error: 'Format must be pdf, csv or xlsx.'}, {status: 400});
    const status = SUBMISSION_STATUSES.find((s) => s === query.get('status')) ?? null;

    const table = buildFundReport(await getFundDashboard(query.get('account') ?? undefined), part, status);
    await audit(actor, {action: 'report.generate', targetType: 'report', targetId: `funds-${part}`, summary: `${FUND_REPORT_PARTS[part]} (${format.toUpperCase()}, ${table.rows.length} rows)`});
    return renderReport(table, format, `ramgarh-csr-fund-${part}`);
  } catch (err) {
    const status = (err as {status?: number}).status ?? 500;
    return NextResponse.json(toActionError(err), {status});
  }
}
