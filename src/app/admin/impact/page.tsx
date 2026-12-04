import type {Metadata} from 'next';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Link} from '@astryxdesign/core/Link';
import {Badge} from '@astryxdesign/core/Badge';
import {Banner} from '@astryxdesign/core/Banner';
import {ProgressBar} from '@/components/ui/progress';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Divider} from '@astryxdesign/core/Divider';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {requirePageActor} from '@/server/authz';
import {can} from '@/server/rbac';
import {listIndicatorsWithObservations, listMonitorableProjects, type IndicatorRow} from '@/server/services/monitoring-review';
import {SECTOR_META, formatDate, formatNumber} from '@/lib/format';
import type {Sector} from '@/server/db/schema';
import {DemoTag, KpiTile, PageHeader} from '@/components/ui/common';
import {FilterBar} from '@/components/partners/filter-bar';
import {Paginator} from '@/components/partners/paginator';
import {facetCounts, getMany, getOne, getPage, matchesAny, paginate, textMatch, withParams, type SearchParams} from '@/components/partners/params';
import {ObservationReviewButtons} from '@/components/monitoring/review-actions';
import {NewIndicatorButton} from '@/components/monitoring/indicator-form';

export const metadata: Metadata = {title: 'Impact'};

const REVIEW_TONE = {SUBMITTED: 'info', ACCEPTED: 'success', RETURNED: 'warning', FLAGGED: 'error'} as const;
const REVIEW_LABEL = {SUBMITTED: 'Awaiting review', ACCEPTED: 'Accepted', RETURNED: 'Returned', FLAGGED: 'Flagged'} as const;
const FREQ: Record<string, string> = {MONTHLY: 'Monthly', QUARTERLY: 'Quarterly', HALF_YEARLY: 'Half-yearly', ANNUAL: 'Annual'};
const PAGE = 8;

/** Progress from baseline toward target, using the latest accepted observation only. */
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
  const [all, projects] = await Promise.all([listIndicatorsWithObservations(), canManage ? listMonitorableProjects() : Promise.resolve([])]);

  const f = {q: getOne(sp, 'q'), sector: getMany(sp, 'sector'), block: getMany(sp, 'block'), project: getMany(sp, 'project'), band: getMany(sp, 'band'), review: getMany(sp, 'review'), frequency: getMany(sp, 'frequency')};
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
  const fc = (k: keyof typeof f, pick: (i: IndicatorRow) => string | null) => facetCounts(all.filter((i) => pass(i, k)), pick);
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
    <VStack gap={5} padding={6}>
      <PageHeader
        title="Impact"
        description="Indicator library and reported observations. Every indicator states what is counted, in what unit, and how it is measured."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Impact'}]}
        actions={canManage ? <NewIndicatorButton projects={projects.map((p) => ({id: p.id, label: `${p.ref} · ${p.title}`}))} /> : undefined}
      />
      <Banner
        status="warning"
        title="Outputs and outcomes, not proof of causation"
        description="Figures show what was reported and reviewed against each indicator. They do not by themselves show that a change was caused by the CSR project; other programmes and conditions also contribute."
      />
      <Grid columns={{minWidth: 190, repeat: 'fit'}} gap={3}>
        <KpiTile label="Indicators" value={rows.length} definition="Matching the current filters." />
        <KpiTile label="With accepted data" value={withData} definition="At least one observation accepted by a reviewer." />
        <KpiTile label="Target met" value={met} definition="Latest accepted value has reached the target." />
        <KpiTile label="Observations awaiting review" value={pendingObs} definition="Submitted or flagged, not yet accepted." />
      </Grid>
      <FilterBar
        resultCount={rows.length}
        searchLabel="Search indicator, definition or project"
        facets={[
          {key: 'band', label: 'Progress to target', options: (Object.keys(BAND_LABEL) as Array<keyof typeof BAND_LABEL>).map((b) => ({value: b, label: BAND_LABEL[b], count: baC[b] ?? 0}))},
          {key: 'review', label: 'Review', options: [{value: 'PENDING', label: 'Has observations to review', count: rC.PENDING ?? 0}, {value: 'CLEAR', label: 'Nothing pending', count: rC.CLEAR ?? 0}]},
          {key: 'sector', label: 'Sector', options: Object.entries(SECTOR_META).map(([v, m]) => ({value: v, label: m.label, count: sC[v] ?? 0}))},
          {key: 'block', label: 'Block', options: blocks.map((b) => ({value: b, label: b, count: bC[b] ?? 0}))},
          {key: 'project', label: 'Project', options: projectOpts.map(([id, l]) => ({value: id, label: l, count: pC[id] ?? 0}))},
          {key: 'frequency', label: 'Frequency', options: Object.entries(FREQ).map(([v, l]) => ({value: v, label: l, count: frC[v] ?? 0}))},
        ]}
      />
      {items.length === 0 ? <EmptyState title="No indicators match these filters" description={canManage ? 'Define an indicator for a partnered project to start tracking impact.' : undefined} /> : null}
      {items.map((i) => {
        const pct = progressToTarget(i);
        const unit = i.unit;
        return (
          <Card key={i.id}>
            <VStack gap={3}>
              <HStack gap={2} hAlign="between" vAlign="start" wrap="wrap">
                <VStack gap={0.5}>
                  <Heading level={3}>{i.name}</Heading>
                  <Text type="supporting" size="sm">
                    <Link href={`/admin/projects/${i.projectId}`}>{i.projectRef}</Link> · {i.projectTitle} · <Link href={withParams(base, sp, {block: i.blockName})}>{i.blockName}</Link>
                  </Text>
                </VStack>
                <HStack gap={1} wrap="wrap">
                  <Badge variant={SECTOR_META[i.sector as Sector]?.color ?? 'neutral'} label={SECTOR_META[i.sector as Sector]?.label ?? i.sector} />
                  {i.pendingCount ? <Badge variant="info" label={`${i.pendingCount} to review`} /> : null}
                </HStack>
              </HStack>
              <Text as="p">{i.definition}</Text>
              <MetadataList columns={4}>
                <MetadataListItem label="Unit">{unit}</MetadataListItem>
                <MetadataListItem label="Baseline">{i.baseline === null ? '—' : formatNumber(Number(i.baseline))}</MetadataListItem>
                <MetadataListItem label="Target">{i.target === null ? '—' : formatNumber(Number(i.target))}</MetadataListItem>
                <MetadataListItem label="Latest accepted">
                  {i.latestAccepted ? `${formatNumber(Number(i.latestAccepted.actualValue))} (to ${formatDate(i.latestAccepted.periodEnd)})` : '—'}
                </MetadataListItem>
                <MetadataListItem label="Frequency">{FREQ[i.frequency] ?? i.frequency}</MetadataListItem>
                <MetadataListItem label="Source">{i.source ?? '—'}</MetadataListItem>
                <MetadataListItem label="Disaggregation">{i.disaggregation ?? '—'}</MetadataListItem>
                <MetadataListItem label="Methodology">{i.methodology}</MetadataListItem>
              </MetadataList>
              {pct !== null ? (
                <ProgressBar label="Progress from baseline to target" value={pct} hasValueLabel variant={pct >= 100 ? 'success' : pct >= 50 ? 'accent' : 'warning'} />
              ) : (
                <Text type="supporting" size="sm">
                  {i.latestAccepted ? 'No target set, so progress to target is not shown.' : 'No accepted observation yet.'}
                </Text>
              )}
              {i.observations.length ? (
                <VStack gap={2}>
                  <Divider />
                  <Text weight="medium">Observations</Text>
                  {i.observations.map((o) => (
                    <VStack key={o.id} gap={1}>
                      <HStack gap={2} vAlign="center" wrap="wrap">
                        <Text weight="medium" hasTabularNumbers>
                          {formatNumber(Number(o.actualValue))} {unit}
                        </Text>
                        <Text type="supporting" size="sm">
                          {formatDate(o.periodStart)} – {formatDate(o.periodEnd)} · reported by {o.reporterName ?? '—'}
                        </Text>
                        <Badge variant={REVIEW_TONE[o.reviewStatus]} label={REVIEW_LABEL[o.reviewStatus]} />
                        {o.isDemo ? <DemoTag compact /> : null}
                      </HStack>
                      <Text type="supporting" size="sm">
                        Method: {o.measurementMethod ?? '—'} · Evidence: {o.evidenceSource ?? '—'}
                        {o.evidenceDocumentId ? (
                          <>
                            {' · '}
                            <Link href={`/api/documents/${o.evidenceDocumentId}`}>evidence file</Link>
                          </>
                        ) : null}
                      </Text>
                      {canManage && (o.reviewStatus === 'SUBMITTED' || o.reviewStatus === 'FLAGGED') ? (
                        <ObservationReviewButtons observationId={o.id} context={`${i.name}: ${formatNumber(Number(o.actualValue))} ${unit}`} />
                      ) : null}
                    </VStack>
                  ))}
                </VStack>
              ) : null}
            </VStack>
          </Card>
        );
      })}
      <Paginator page={page} totalItems={totalItems} pageSize={PAGE} />
    </VStack>
  );
}
