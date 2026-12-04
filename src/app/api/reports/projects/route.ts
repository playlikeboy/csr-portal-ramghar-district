import {NextResponse} from 'next/server';
import {requireActor} from '@/server/authz';
import {audit} from '@/server/audit';
import {toActionError} from '@/server/action';
import {listAllProjects, parseProjectFilters} from '@/server/services/project-queries';
import {isExportFormat, makeTable, renderReport} from '@/server/services/reports';
import {STATUS_META} from '@/server/workflow';
import {READINESS_LABEL, SECTOR_META} from '@/lib/format';

/** GET /api/reports/projects?format=…&<project list filters> — exports exactly what the project list shows (scoped by role). */
export async function GET(req: Request) {
  try {
    const actor = await requireActor('report.generate');
    const url = new URL(req.url);
    const format = url.searchParams.get('format') ?? 'csv';
    if (!isExportFormat(format)) return NextResponse.json({ok: false, error: 'Format must be pdf, csv or xlsx.'}, {status: 400});
    const filters = parseProjectFilters(url.searchParams, {pageSize: 100});
    const rows = await listAllProjects(actor, filters, {limit: 5000});
    const chips = [...url.searchParams.entries()].filter(([k]) => !['format', 'page', 'pageSize', 'sort'].includes(k)).map(([k, v]) => `${k}: ${v}`);
    const table = makeTable({
      title: 'Project list export',
      description: 'Projects matching the filters applied in the project bank, limited to records your role may view.',
      filtersText: chips.length ? chips.join(' · ') : 'All projects visible to you',
      hasDemoData: rows.some((r) => r.isDemo),
      columns: [
        {key: 'ref', label: 'Reference', kind: 'text', width: 1.1},
        {key: 'title', label: 'Project', kind: 'text', width: 2.6},
        {key: 'sector', label: 'Sector', kind: 'text'},
        {key: 'block', label: 'Block', kind: 'text', width: 0.8},
        {key: 'panchayat', label: 'Panchayat', kind: 'text', width: 0.9},
        {key: 'village', label: 'Village', kind: 'text', width: 0.9},
        {key: 'department', label: 'Department', kind: 'text', width: 1.4},
        {key: 'status', label: 'Status', kind: 'text'},
        {key: 'readiness', label: 'Readiness', kind: 'text', width: 0.9},
        {key: 'estimatedBudget', label: 'Estimated cost', kind: 'money'},
        {key: 'approvedBudget', label: 'Approved cost', kind: 'money'},
        {key: 'targetBeneficiaries', label: 'Target beneficiaries', kind: 'number'},
        {key: 'demo', label: 'Record type', kind: 'text', width: 0.8},
      ],
      rows: rows.map((r) => ({
        ref: r.referenceNumber,
        title: r.title,
        sector: SECTOR_META[r.sector].label,
        block: r.blockName,
        panchayat: r.panchayat,
        village: r.village,
        department: r.departmentName,
        status: STATUS_META[r.status].label,
        readiness: READINESS_LABEL[r.readinessStatus] ?? r.readinessStatus,
        estimatedBudget: Number(r.estimatedBudget),
        approvedBudget: r.approvedBudget === null ? null : Number(r.approvedBudget),
        targetBeneficiaries: r.targetBeneficiaries,
        demo: r.isDemo ? 'Illustrative demo' : 'Record',
      })),
      notes: ['Estimated cost is the department estimate at proposal stage; approved cost is recorded with the competent-authority decision.', 'Source: Ramgarh CSR Connect project bank.'],
    });
    await audit(actor, {action: 'report.generate', targetType: 'report', targetId: 'projects', summary: `Project list export (${format.toUpperCase()}, ${rows.length} rows)`});
    return renderReport(table, format, 'ramgarh-csr-projects');
  } catch (err) {
    const status = (err as {status?: number}).status ?? 500;
    return NextResponse.json(toActionError(err), {status});
  }
}
