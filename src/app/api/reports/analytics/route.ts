import {NextResponse} from 'next/server';
import {requireActor} from '@/server/authz';
import {audit} from '@/server/audit';
import {toActionError} from '@/server/action';
import {applyFilters, DIMENSIONS, drill, loadProjectFacts, MEASURES, parseAnalyticsFilters, type DimensionKey} from '@/server/services/analytics';
import {describeFilters, isExportFormat, makeTable, renderReport} from '@/server/services/reports';

/** Exports the analytics explorer's current drill level (all measures, one row per group). */
export async function GET(req: Request) {
  try {
    const actor = await requireActor('report.generate');
    const url = new URL(req.url);
    const format = url.searchParams.get('format') ?? 'xlsx';
    if (!isExportFormat(format)) return NextResponse.json({ok: false, error: 'Format must be pdf, csv or xlsx.'}, {status: 400});
    const sp = Object.fromEntries(url.searchParams);
    const dim = (sp.dim && sp.dim in DIMENSIONS ? sp.dim : 'block') as DimensionKey;
    const path = (sp.path ?? '').split('>').map((s) => s.trim()).filter(Boolean);
    const filters = parseAnalyticsFilters(sp);
    // Department roles can only ever export their own department's records, whatever the URL says.
    if (actor.role === 'DEPARTMENT_SUBMITTER' || actor.role === 'DEPARTMENT_REVIEWER') {
      if (!actor.departmentId) return NextResponse.json({ok: false, error: 'Your account is not linked to a department.'}, {status: 403});
      filters.department = [actor.departmentId];
    }
    const facts = applyFilters(await loadProjectFacts(), filters);
    const d = drill(facts, dim, path, filters.basis);
    const table = makeTable({
      title: `Analytics — ${DIMENSIONS[dim].label} by ${d.levelLabel.toLowerCase()}${d.pathLabels.length ? ` (${d.pathLabels.join(' › ')})` : ''}`,
      description: `Drill-down view exported from the analytics explorer. Level: ${d.levelLabel}.`,
      filtersText: describeFilters(filters),
      hasDemoData: d.scoped.some((f) => f.isDemo),
      columns: [
        {key: 'label', label: d.levelLabel, kind: 'text', width: 2.4},
        {key: 'count', label: MEASURES.count.label, kind: 'number', width: 0.7},
        {key: 'estimatedBudget', label: MEASURES.estimatedBudget.label, kind: 'money'},
        {key: 'approvedBudget', label: MEASURES.approvedBudget.label, kind: 'money'},
        {key: 'csrCommitment', label: MEASURES.csrCommitment.label, kind: 'money'},
        {key: 'fundsReleased', label: MEASURES.fundsReleased.label, kind: 'money'},
        {key: 'expenditureReported', label: MEASURES.expenditureReported.label, kind: 'money'},
        {key: 'expenditureVerified', label: MEASURES.expenditureVerified.label, kind: 'money'},
        {key: 'otherSchemeFunding', label: MEASURES.otherSchemeFunding.label, kind: 'money'},
        {key: 'targetBeneficiaries', label: MEASURES.targetBeneficiaries.label, kind: 'number'},
        {key: 'milestoneCompletion', label: MEASURES.milestoneCompletion.label, kind: 'percent', width: 0.8},
        {key: 'indicatorAchievement', label: MEASURES.indicatorAchievement.label, kind: 'percent', width: 0.8},
      ],
      rows: d.rows
        .sort((a, b) => b.agg.estimatedBudget - a.agg.estimatedBudget)
        .map((r) => ({label: r.label, count: r.agg.count, estimatedBudget: r.agg.estimatedBudget, approvedBudget: r.agg.approvedBudget, csrCommitment: r.agg.csrCommitment, fundsReleased: r.agg.fundsReleased, expenditureReported: r.agg.expenditureReported, expenditureVerified: r.agg.expenditureVerified, otherSchemeFunding: r.agg.otherSchemeFunding, targetBeneficiaries: r.agg.targetBeneficiaries, milestoneCompletion: r.agg.milestoneCompletion, indicatorAchievement: r.agg.indicatorAchievement})),
      totals: {label: 'Total (distinct projects)', count: d.total.count, estimatedBudget: d.total.estimatedBudget, approvedBudget: d.total.approvedBudget, csrCommitment: d.total.csrCommitment, fundsReleased: d.total.fundsReleased, expenditureReported: d.total.expenditureReported, expenditureVerified: d.total.expenditureVerified, otherSchemeFunding: d.total.otherSchemeFunding, targetBeneficiaries: d.total.targetBeneficiaries, milestoneCompletion: d.total.milestoneCompletion, indicatorAchievement: d.total.indicatorAchievement},
      notes: [
        ...Object.values(MEASURES).map((m) => `${m.label}: ${m.definition}`),
        'Financial categories are separate measures and are never added together.',
        dim === 'organization' ? 'A project with several partners appears under each partner; the total row counts each project once.' : 'Source: Ramgarh CSR Connect project bank.',
      ],
    });
    await audit(actor, {action: 'report.generate', targetType: 'report', targetId: 'analytics', summary: `${table.title} (${format.toUpperCase()})`});
    return renderReport(table, format, `ramgarh-csr-analytics-${dim}`);
  } catch (err) {
    const status = (err as {status?: number}).status ?? 500;
    return NextResponse.json(toActionError(err), {status});
  }
}
