import type {Metadata} from 'next';
import {FinancialForm} from '@/components/partner-workspace/report-forms';
import {DemoTag, PageHeader, SurfaceCard, ToneChip} from '@/components/ui/common';
import {SimpleCell, SimpleRow} from '@/components/ui/simple-table';
import {PagedTable} from '@/components/ui/list-pagination';
import {formatDate, formatINR} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {partnerMonitoring} from '@/server/services/partner';

export const metadata: Metadata = {title: 'Financial reports'};
const REPORTABLE = ['PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION', 'DELAYED', 'COMPLETED'];

export default async function Page() {
  const actor = await requirePageActor({workspace: 'agency', permission: 'financial.submit', next: '/agency/financials'});
  const {org, projects} = await partnerMonitoring(actor);
  const reportable = projects.filter((p) => REPORTABLE.includes(p.status) && !p.isFrozen);
  const rows = projects.flatMap((p) => p.financials.map((f) => ({...f, projectTitle: p.title, isOwn: f.organizationId === org.id})));

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        title="Financial reports"
        description="Money received and spent, period by period."
      />
      <FinancialForm
        projects={reportable.map((p) => ({id: p.id, title: p.title, referenceNumber: p.referenceNumber}))}
        canStateCommitment={false}
      />
      {rows.length > 0 ? (
        <SurfaceCard title="Reports on your projects">
          <PagedTable headers={['Project', 'Period', 'Funds released', 'Expenditure reported', 'Expenditure verified', 'Other scheme', 'Status']} pageSize={20}>
            {rows.map((f) => (
              <SimpleRow key={f.id}>
                <SimpleCell>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span>{f.projectTitle}</span>
                    {!f.isOwn ? <ToneChip tone="neutral" label="Funder report" /> : null}
                    <DemoTag isDemo={f.isDemo} compact />
                  </div>
                </SimpleCell>
                <SimpleCell>{`${formatDate(f.periodStart)} – ${formatDate(f.periodEnd)}`}</SimpleCell>
                <SimpleCell className="tabular-nums">{formatINR(f.fundsReleased)}</SimpleCell>
                <SimpleCell className="tabular-nums">{formatINR(f.expenditureReported)}</SimpleCell>
                <SimpleCell className="tabular-nums">{formatINR(f.expenditureVerified)}</SimpleCell>
                <SimpleCell className="tabular-nums">
                  {f.otherSchemeFunding ? `${formatINR(f.otherSchemeFunding)}${f.otherSchemeName ? ` (${f.otherSchemeName})` : ''}` : '—'}
                </SimpleCell>
                <SimpleCell>
                  <div className="flex flex-col gap-1">
                    <ToneChip
                      tone={f.status === 'VERIFIED' ? 'success' : f.status === 'RETURNED' ? 'warning' : 'info'}
                      label={f.status.charAt(0) + f.status.slice(1).toLowerCase()}
                    />
                    {f.status === 'RETURNED' && f.reviewComment ? (
                      <span className="text-caption-1-regular text-text-secondary">{f.reviewComment}</span>
                    ) : null}
                  </div>
                </SimpleCell>
              </SimpleRow>
            ))}
          </PagedTable>
        </SurfaceCard>
      ) : null}
    </div>
  );
}
