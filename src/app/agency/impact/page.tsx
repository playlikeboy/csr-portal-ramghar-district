import type {Metadata} from 'next';
import {ImpactForm} from '@/components/partner-workspace/report-forms';
import {PageHeader, SurfaceCard, ToneChip} from '@/components/ui/common';
import {SimpleCell, SimpleRow} from '@/components/ui/simple-table';
import {PagedTable} from '@/components/ui/list-pagination';
import {formatDate, formatNumber} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {partnerMonitoring} from '@/server/services/partner';

export const metadata: Metadata = {title: 'Impact reports'};
const REPORTABLE = ['PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION', 'DELAYED', 'COMPLETED'];

export default async function Page() {
  const actor = await requirePageActor({workspace: 'agency', permission: 'impact.submit', next: '/agency/impact'});
  const {projects} = await partnerMonitoring(actor);
  const indicators = projects
    .filter((p) => REPORTABLE.includes(p.status))
    .flatMap((p) => p.indicators.map((i) => ({...i, projectTitle: p.title, isFrozen: p.isFrozen})));

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        title="Impact reports"
        description="Results measured against the agreed targets."
      />
      <ImpactForm
        indicators={indicators.filter((i) => !i.isFrozen).map((i) => ({
          id: i.id,
          name: i.name,
          unit: i.unit,
          projectTitle: i.projectTitle,
          definition: i.definition,
          methodology: i.methodology,
        }))}
      />
      {indicators.length > 0 ? (
        <SurfaceCard title="Targets and results">
          <PagedTable headers={['Indicator', 'Project', 'Baseline', 'Target', 'Latest', 'Period', 'Review']} pageSize={20}>
            {indicators.map((i) => {
              const o = i.observations[0];
              return (
                <SimpleRow key={i.id}>
                  <SimpleCell>{i.name}</SimpleCell>
                  <SimpleCell>{i.projectTitle}</SimpleCell>
                  <SimpleCell className="tabular-nums">{`${formatNumber(i.baseline)} ${i.unit}`}</SimpleCell>
                  <SimpleCell className="tabular-nums">{`${formatNumber(i.target)} ${i.unit}`}</SimpleCell>
                  <SimpleCell className="tabular-nums">{o ? `${formatNumber(o.actualValue)} ${i.unit}` : '—'}</SimpleCell>
                  <SimpleCell>{o ? `${formatDate(o.periodStart)} – ${formatDate(o.periodEnd)}` : '—'}</SimpleCell>
                  <SimpleCell>
                    {o ? (
                      <ToneChip
                        tone={o.reviewStatus === 'ACCEPTED' ? 'success' : o.reviewStatus === 'SUBMITTED' ? 'info' : 'warning'}
                        label={o.reviewStatus.charAt(0) + o.reviewStatus.slice(1).toLowerCase()}
                      />
                    ) : (
                      '—'
                    )}
                  </SimpleCell>
                </SimpleRow>
              );
            })}
          </PagedTable>
        </SurfaceCard>
      ) : null}
    </div>
  );
}
