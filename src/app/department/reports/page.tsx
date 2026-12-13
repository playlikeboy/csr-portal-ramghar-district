import Link from 'next/link';
import {DrillBarChart} from '@/components/admin/charts';
import {AlertBanner, KpiTile, PageHeader, SurfaceCard} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {SECTOR_META, formatINR, formatINRCompact, formatNumber} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {deptIdOf, deptPortfolio, getDepartment} from '@/server/services/department';
import {STATUS_META} from '@/server/workflow';

export const metadata = {title: 'Department reports'};

const REPORTS: Array<{type: string; title: string; description: string}> = [
  {type: 'portfolio', title: 'Project portfolio', description: 'Every project with sector, location, status, readiness and cost.'},
  {type: 'block', title: 'Block-wise summary', description: 'Projects, costs and beneficiaries by block.'},
  {type: 'sector', title: 'Sector-wise summary', description: 'Projects, costs and beneficiaries by sector.'},
  {type: 'progress', title: 'Physical progress', description: 'Milestones, completion and latest accepted progress.'},
  {type: 'financial', title: 'Financial categories', description: 'Seven separate cost categories per project — never added together.'},
  {type: 'delayed', title: 'Delayed projects', description: 'Projects delayed or with overdue milestones.'},
];

export default async function DepartmentReportsPage() {
  const actor = await requirePageActor({workspace: 'department', permission: 'report.generate'});
  const deptId = deptIdOf(actor);
  const [dept, {byBlock, bySector, byStatus}] = await Promise.all([getDepartment(deptId), deptPortfolio(actor)]);
  const total = byStatus.reduce((s, r) => s + r.n, 0);
  const budget = byStatus.reduce((s, r) => s + Number(r.budget), 0);
  const approved = bySector.reduce((s, r) => s + Number(r.approved), 0);
  const beneficiaries = byBlock.reduce((s, r) => s + Number(r.beneficiaries), 0);
  const href = (type: string, format: string) => `/api/reports/${type}?department=${deptId}&format=${format}`;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader
        title="Reports"
        description={`Portfolio summary and downloadable reports for ${dept?.name ?? 'your department'}. Every download is logged in the audit trail.`}
        breadcrumbs={[{label: 'Department', href: '/department/dashboard'}, {label: 'Reports'}]}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile label="Projects" value={formatNumber(total)} definition="All statuses" />
        <KpiTile label="Estimated cost" value={formatINRCompact(budget)} definition="Sum of department estimates" />
        <KpiTile label="Approved cost" value={formatINRCompact(approved)} definition="Sanctioned by competent authority" />
        <KpiTile label="Target beneficiaries" value={formatNumber(beneficiaries)} definition="Sum of proposal targets (may overlap)" />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <SurfaceCard title="Projects by block">
          <DrillBarChart
            label="Projects by block"
            layout="horizontal"
            data={byBlock.map((b) => ({label: b.block, value: b.n, secondary: formatINRCompact(Number(b.budget))}))}
            color="blue"
          />
        </SurfaceCard>
        <SurfaceCard title="Estimated cost by sector">
          <DrillBarChart
            label="Estimated cost by sector"
            unit="inr"
            multicolor
            data={bySector.map((s) => ({
              label: SECTOR_META[s.sector].label,
              value: Number(s.budget),
              href: `/department/projects?sector=${s.sector}`,
              secondary: `${s.n} projects`,
            }))}
          />
        </SurfaceCard>
      </div>

      <SurfaceCard padding="none">
        <SimpleTable headers={['Status', 'Projects', 'Estimated cost']}>
          {byStatus.map((r) => (
            <SimpleRow key={r.status}>
              <SimpleCell>
                <Link href={`/department/projects?status=${r.status}`} className="text-body-medium text-text-brand hover:underline">
                  {STATUS_META[r.status].label}
                </Link>
              </SimpleCell>
              <SimpleCell className="tabular-nums">{formatNumber(r.n)}</SimpleCell>
              <SimpleCell className="tabular-nums">{formatINR(Number(r.budget))}</SimpleCell>
            </SimpleRow>
          ))}
        </SimpleTable>
      </SurfaceCard>

      <section className="flex flex-col gap-3">
        <h2 className="text-title-3-semibold text-text-primary">Download reports</h2>
        <AlertBanner
          tone="info"
          title="Reports are filtered to your department"
          description="PDF for printing and circulation, CSV/XLSX for further analysis."
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {REPORTS.map((r) => (
            <SurfaceCard key={r.type} title={r.title} subtitle={r.description}>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={href(r.type, 'pdf')}
                  download
                  className="inline-flex h-8 items-center rounded-lg bg-accent-600 px-3 text-body-2-medium text-white transition-colors hover:bg-accent-700"
                >
                  PDF
                </a>
                <a
                  href={href(r.type, 'csv')}
                  download
                  className="inline-flex h-8 items-center rounded-lg border border-border-button-default bg-background-primary-default px-3 text-body-2-medium text-text-primary transition-colors hover:bg-background-secondary-hover"
                >
                  CSV
                </a>
                <a
                  href={href(r.type, 'xlsx')}
                  download
                  className="inline-flex h-8 items-center rounded-lg border border-border-button-default bg-background-primary-default px-3 text-body-2-medium text-text-primary transition-colors hover:bg-background-secondary-hover"
                >
                  Excel
                </a>
              </div>
            </SurfaceCard>
          ))}
        </div>
      </section>
    </div>
  );
}
