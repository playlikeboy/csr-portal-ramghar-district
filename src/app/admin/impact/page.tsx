import type {Metadata} from 'next';
import Link from 'next/link';
import {DeleteValueButton, IndicatorActions} from '@/components/monitoring/impact-record-actions';
import {NewIndicatorButton} from '@/components/monitoring/indicator-form';
import {ObservationReviewButtons} from '@/components/monitoring/review-actions';
import {FilterBar} from '@/components/partners/filter-bar';
import {Paginator} from '@/components/partners/paginator';
import {facetCounts, getMany, getOne, getPage, matchesAny, paginate, textMatch, withParams, type SearchParams} from '@/components/partners/params';
import {AlertBanner, DemoTag, EmptyStateCard, KpiTile, MetadataGrid, PageHeader, SurfaceCard, ToneChip} from '@/components/ui/common';
import {ClientPagedNodes} from '@/components/ui/list-pagination';
import {ProgressBar} from '@/components/ui/progress';
import {SECTOR_META, formatDate, formatNumber} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import type {Sector} from '@/server/db/schema';
import {can} from '@/server/rbac';
import {listFrozenIds} from '@/server/services/freeze';
import {listIndicatorsWithObservations, listMonitorableProjects, type IndicatorRow} from '@/server/services/monitoring-review';

export const metadata: Metadata = {title: 'Impact'};

const REVIEW_TONE = {SUBMITTED: 'info', ACCEPTED: 'success', RETURNED: 'warning', FLAGGED: 'danger'} as const;
const REVIEW_LABEL = {SUBMITTED: 'Awaiting review', ACCEPTED: 'Accepted', RETURNED: 'Returned', FLAGGED: 'Flagged'} as const;
const FREQ: Record<string, string> = {MONTHLY: 'Monthly', QUARTERLY: 'Quarterly', HALF_YEARLY: 'Half-yearly', ANNUAL: 'Annual'};
const PAGE = 8;

function progressToTarget(i: IndicatorRow) {
  const target = i.target === null ? null : Number(i.target);
  const baseline = i.baseline === null ? 0 : Number(i.baseline);
  const actual = i.latestAccepted ? Number(i.latestAccepted.actualValue) : null;
  if (target === null || actual === null || target === baseline) return null;
  return Math.max(0, Math.min(100, Math.round(((actual - baseline) / (target - baseline)) * 100)));
}
const band = (i: IndicatorRow) => {
  const p = progressToTarget(i);
  if (p === null) return i.latestAccepted ? 'NO_TARGET' : 'NO_DATA';
  return p >= 100 ? 'MET' : p >= 50 ? 'HALF' : 'BELOW_HALF';
};
const BAND_LABEL = {MET: 'Target met', HALF: '50–99% of target', BELOW_HALF: 'Under 50%', NO_TARGET: 'No target set', NO_DATA: 'No accepted data'} as const;

export default async function ImpactPage({searchParams}: {searchParams: Promise<SearchParams>}) {
  const actor = await requirePageActor({workspace: 'admin', permission: 'project.view_internal'});
  const sp = await searchParams;
  const base = '/admin/impact';
  const canManage = can(actor.role, 'impact.manage');
  const [all, projects, frozen] = await Promise.all([listIndicatorsWithObservations(), canManage ? listMonitorableProjects() : [], listFrozenIds('project')]);

  const f = {
    q: getOne(sp, 'q'),
    sector: getMany(sp, 'sector'),
    block: getMany(sp, 'block'),
    project: getMany(sp, 'project'),
    band: getMany(sp, 'band'),
    review: getMany(sp, 'review'),
    frequency: getMany(sp, 'frequency'),
  };
  const reviewState = (i: IndicatorRow) => (i.pendingCount > 0 ? 'PENDING' : 'CLEAR');
  const pass = (i: IndicatorRow, skip?: keyof typeof f) =>
    (skip === 'q' || textMatch(f.q, i.name, i.definition, i.projectTitle, i.projectRef, i.unit)) &&
    (skip === 'sector' || matchesAny(i.sector, f.sector)) &&
    (skip === 'block' || matchesAny(i.blockName, f.block)) &&
    (skip === 'project' || matchesAny(i.projectId, f.project)) &&
    (skip === 'band' || matchesAny(band(i), f.band)) &&
    (skip === 'review' || matchesAny(reviewState(i), f.review)) &&
    (skip === 'frequency' || matchesAny(i.frequency, f.frequency));
  const rows = all.filter((i) => pass(i)).sort((a, b) => b.pendingCount - a.pendingCount);
  const fc = (k: keyof typeof f, pick: (i: IndicatorRow) => string | null) =>
    facetCounts(
      all.filter((i) => pass(i, k)),
      pick,
    );
  const sC = fc('sector', (i) => i.sector);
  const bC = fc('block', (i) => i.blockName);
  const pC = fc('project', (i) => i.projectId);
  const baC = fc('band', band);
  const rC = fc('review', reviewState);
  const frC = fc('frequency', (i) => i.frequency);
  const blocks = [...new Set(all.map((i) => i.blockName))].sort();
  const projectOpts = [...new Map(all.map((i) => [i.projectId, `${i.projectRef} · ${i.projectTitle}`])).entries()];

  const pendingObs = rows.reduce((s, i) => s + i.pendingCount, 0);
  const withData = rows.filter((i) => i.latestAccepted).length;
  const met = rows.filter((i) => band(i) === 'MET').length;
  const {items, page, totalItems} = paginate(rows, getPage(sp), PAGE);

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        title="Impact"
        description="Indicator library and reported observations. Every indicator states what is counted, in what unit, and how it is measured."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Impact'}]}
        actions={canManage ? <NewIndicatorButton projects={projects.map((p) => ({id: p.id, label: `${p.ref} · ${p.title}`}))} /> : undefined}
      />

      <AlertBanner
        tone="warning"
        title="Outputs and outcomes, not proof of causation"
        description="Figures show what was reported and reviewed against each indicator. They do not by themselves show that a change was caused by the CSR project; other programmes and conditions also contribute."
      />

      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile label="Indicators" value={rows.length} definition="Matching the current filters." />
        <KpiTile label="With accepted data" value={withData} definition="At least one observation accepted by a reviewer." />
        <KpiTile label="Target met" value={met} definition="Latest accepted value has reached the target." />
        <KpiTile label="Observations awaiting review" value={pendingObs} definition="Submitted or flagged, not yet accepted." />
      </div>

      <FilterBar
        resultCount={rows.length}
        searchLabel="Search indicator, definition or project"
        facets={[
          {
            key: 'band',
            label: 'Progress to target',
            options: (Object.keys(BAND_LABEL) as Array<keyof typeof BAND_LABEL>).map((b) => ({
              value: b,
              label: BAND_LABEL[b],
              count: baC[b] ?? 0,
            })),
          },
          {
            key: 'review',
            label: 'Review',
            options: [
              {value: 'PENDING', label: 'Has observations to review', count: rC.PENDING ?? 0},
              {value: 'CLEAR', label: 'Nothing pending', count: rC.CLEAR ?? 0},
            ],
          },
          {key: 'sector', label: 'Sector', options: Object.entries(SECTOR_META).map(([v, m]) => ({value: v, label: m.label, count: sC[v] ?? 0}))},
          {key: 'block', label: 'Block', options: blocks.map((b) => ({value: b, label: b, count: bC[b] ?? 0}))},
          {key: 'project', label: 'Project', options: projectOpts.map(([id, l]) => ({value: id, label: l, count: pC[id] ?? 0}))},
          {key: 'frequency', label: 'Frequency', options: Object.entries(FREQ).map(([v, l]) => ({value: v, label: l, count: frC[v] ?? 0}))},
        ]}
      />

      {items.length === 0 ? (
        <EmptyStateCard
          title="No indicators match these filters"
          description={canManage ? 'Add an indicator to start tracking impact.' : undefined}
        />
      ) : (
        items.map((i) => {
          const pct = progressToTarget(i);
          const unit = i.unit;
          return (
            <SurfaceCard key={i.id} className="min-w-0">
              <div className="flex min-w-0 flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <h3 className="break-words text-headline-medium text-text-primary">{i.name}</h3>
                    <span className="text-caption-1-regular text-text-secondary">
                      <Link href={`/admin/projects/${i.projectId}`} className="text-text-brand hover:underline">
                        {i.projectRef}
                      </Link>{' '}
                      · {i.projectTitle} ·{' '}
                      <Link href={withParams(base, sp, {block: i.blockName})} className="text-text-brand hover:underline">
                        {i.blockName}
                      </Link>
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <ToneChip
                      tone={SECTOR_META[i.sector as Sector]?.color ?? 'neutral'}
                      label={SECTOR_META[i.sector as Sector]?.label ?? i.sector}
                    />
                    {i.pendingCount ? <ToneChip tone="info" label={`${i.pendingCount} to review`} /> : null}
                    {canManage && !frozen.has(i.projectId) ? (
                      <IndicatorActions
                        indicator={{id: i.id, name: i.name, definition: i.definition, unit, baseline: i.baseline, target: i.target, methodology: i.methodology, frequency: i.frequency, disaggregation: i.disaggregation, source: i.source, updatedAt: i.updatedAt}}
                      />
                    ) : null}
                  </div>
                </div>

                <p className="break-words text-body-2-regular text-text-primary">{i.definition}</p>

                <MetadataGrid
                  items={[
                    {label: 'Unit', value: unit},
                    {label: 'Baseline', value: i.baseline === null ? '—' : formatNumber(Number(i.baseline))},
                    {label: 'Target', value: i.target === null ? '—' : formatNumber(Number(i.target))},
                    {
                      label: 'Latest accepted',
                      value: i.latestAccepted ? `${formatNumber(Number(i.latestAccepted.actualValue))} (to ${formatDate(i.latestAccepted.periodEnd)})` : '—',
                    },
                    {label: 'Frequency', value: FREQ[i.frequency] ?? i.frequency},
                    {label: 'Source', value: i.source ?? '—'},
                    {label: 'Disaggregation', value: i.disaggregation ?? '—'},
                    {label: 'Methodology', value: i.methodology},
                  ]}
                />

                {pct !== null ? (
                  <ProgressBar
                    label="Progress from baseline to target"
                    value={pct}
                    showValue
                    tone={pct >= 100 ? 'success' : pct >= 50 ? 'accent' : 'warning'}
                  />
                ) : (
                  <p className="text-caption-1-regular text-text-secondary">
                    {i.latestAccepted ? 'No target set, so progress to target is not shown.' : 'No accepted observation yet.'}
                  </p>
                )}

                {i.observations.length ? (
                  <div className="flex flex-col gap-2.5 border-t border-separator-border pt-3">
                    <span className="text-body-2-medium text-text-primary">Observations</span>
                    <ClientPagedNodes pageSize={5} className="flex flex-col gap-2.5">
                      {i.observations.map((o) => (
                        <div key={o.id} className="flex flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-body-2-medium text-text-primary tabular-nums">
                              {formatNumber(Number(o.actualValue))} {unit}
                            </span>
                            <span className="text-caption-1-regular text-text-secondary">
                              {formatDate(o.periodStart)} – {formatDate(o.periodEnd)} · reported by {o.reporterName ?? '—'}
                            </span>
                            <ToneChip tone={REVIEW_TONE[o.reviewStatus]} label={REVIEW_LABEL[o.reviewStatus]} />
                            {o.isDemo ? <DemoTag compact /> : null}
                            {canManage && !frozen.has(i.projectId) ? <DeleteValueButton id={o.id} name={`${formatNumber(Number(o.actualValue))} ${unit}, to ${formatDate(o.periodEnd)}`} /> : null}
                          </div>
                          <span className="text-caption-1-regular text-text-secondary">
                            Method: {o.measurementMethod ?? '—'} · Evidence: {o.evidenceSource ?? '—'}
                            {o.evidenceDocumentId ? (
                              <>
                                {' · '}
                                <Link href={`/api/documents/${o.evidenceDocumentId}`} className="text-text-brand hover:underline">
                                  evidence file
                                </Link>
                              </>
                            ) : null}
                          </span>
                          {canManage && (o.reviewStatus === 'SUBMITTED' || o.reviewStatus === 'FLAGGED') ? (
                            <ObservationReviewButtons
                              observationId={o.id}
                              context={`${i.name}: ${formatNumber(Number(o.actualValue))} ${unit}`}
                            />
                          ) : null}
                        </div>
                      ))}
                    </ClientPagedNodes>
                  </div>
                ) : null}
              </div>
            </SurfaceCard>
          );
        })
      )}

      <Paginator page={page} totalItems={totalItems} pageSize={PAGE} />
    </div>
  );
}
