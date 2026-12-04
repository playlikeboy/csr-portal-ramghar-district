import type {Metadata} from 'next';
import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {VStack} from '@astryxdesign/core/Stack';
import {requirePageActor} from '@/server/authz';
import {can} from '@/server/rbac';
import {STATUS_META} from '@/server/workflow';
import {PROJECT_STATUSES} from '@/server/db/schema';
import {
  applyFilters,
  DATE_BASIS_LABEL,
  DIMENSIONS,
  drill,
  filterOptions,
  filtersToParams,
  loadProjectFacts,
  MEASURE_KEYS,
  MEASURES,
  parseAnalyticsFilters,
  pivot,
  trend,
  aggregate,
  measureValue,
  type Aggregate,
  type AnalyticsFilters,
  type DimensionKey,
  type MeasureKey,
} from '@/server/services/analytics';
import {READINESS_LABEL} from '@/lib/format';
import {DemoTag, PageHeader} from '@/components/ui/common';
import {ExportButtons} from '@/components/reports/export-buttons';
import {UrlFilters, type FilterField} from '@/components/reports/url-filters';
import {AnalyticsExplorer} from '@/components/analytics/explorer';
import type {ExplorerData, ExplorerRow} from '@/components/analytics/types';

export const metadata: Metadata = {title: 'Analytics explorer'};

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function values(a: Aggregate): Record<string, number | null> {
  return Object.fromEntries(MEASURE_KEYS.map((k) => [k, measureValue(a, k)]));
}

/** Maps the current filters + drill path to the project list's query parameters. */
function projectListParams(f: AnalyticsFilters, dim: DimensionKey, path: string[]): URLSearchParams {
  const p = new URLSearchParams();
  const set = (k: string, v: string[]) => v.length && p.set(k, v.join(','));
  set('sector', f.sector);
  set('department', f.department);
  set('readiness', f.readiness);
  let statuses = [...f.status];
  if (f.stage.length) statuses = (statuses.length ? statuses : [...PROJECT_STATUSES]).filter((s) => f.stage.includes(STATUS_META[s].stage));
  let blocks = f.block;
  if (f.org[0]) p.set('org', f.org[0]);
  if (f.budgetMin !== null) p.set('budgetMin', String(f.budgetMin));
  if (f.budgetMax !== null) p.set('budgetMax', String(f.budgetMax));
  if (f.q) p.set('q', f.q);
  if (dim === 'block') {
    if (path[0]) blocks = [path[0]];
    if (path[1] && path[1] !== 'Unspecified') p.set('panchayat', path[1]);
    if (path[2] && path[2] !== 'Unspecified') p.set('village', path[2]);
  }
  if (dim === 'sector' && path[0]) p.set('sector', path[0]);
  if (dim === 'department' && path[0]) p.set('department', path[0]);
  if (dim === 'organization' && path[0] && path[0] !== 'none') p.set('org', path[0]);
  if (dim === 'status') {
    if (path[0]) statuses = (statuses.length ? statuses : [...PROJECT_STATUSES]).filter((s) => STATUS_META[s].stage === path[0]);
    if (path[1]) statuses = [path[1] as (typeof PROJECT_STATUSES)[number]];
  }
  set('block', blocks);
  set('status', statuses);
  return p;
}

export default async function AnalyticsPage({searchParams}: {searchParams: Promise<SP>}) {
  const actor = await requirePageActor({workspace: 'admin', permission: 'project.view_internal', next: '/admin/analytics'});
  const sp = await searchParams;
  const filters = parseAnalyticsFilters(sp);
  const dimRaw = one(sp.dim);
  const dim: DimensionKey = dimRaw && dimRaw in DIMENSIONS ? (dimRaw as DimensionKey) : 'block';
  const path = (one(sp.path) ?? '')
    .split('>')
    .map((s) => s.trim())
    .filter(Boolean);
  const measureRaw = one(sp.measure);
  const measure: MeasureKey = measureRaw && measureRaw in MEASURES ? (measureRaw as MeasureKey) : 'estimatedBudget';
  const chartRaw = one(sp.chart);
  const chart = chartRaw === 'donut' || chartRaw === 'stacked' ? chartRaw : 'bar';
  const pivotBy = one(sp.pivot) === 'sector' ? 'sector' : 'stage';
  const compareKeys = (one(sp.compare) ?? '').split('|').filter(Boolean).slice(0, 6);

  const all = await loadProjectFacts();
  const facts = applyFilters(all, filters);
  const d = drill(facts, dim, path, filters.basis);
  const levels = DIMENSIONS[dim].levels;
  const depth = d.path.length;

  const base = filtersToParams(filters);
  const viewParams = (over: Record<string, string | null>) => {
    const p = new URLSearchParams(base);
    const state: Record<string, string | null> = {
      dim,
      path: d.path.join('>') || null,
      measure: measure === 'estimatedBudget' ? null : measure,
      chart: chart === 'bar' ? null : chart,
      pivot: pivotBy === 'stage' ? null : pivotBy,
      compare: compareKeys.join('|') || null,
      ...over,
    };
    for (const [k, v] of Object.entries(state)) if (v) p.set(k, v);
    return `/admin/analytics?${p.toString()}`;
  };

  const rows: ExplorerRow[] = d.rows
    .sort((a, b) => (measureValue(b.agg, measure) ?? -1) - (measureValue(a.agg, measure) ?? -1))
    .map((r) => {
      const nextPath = [...d.path, r.key];
      const isCompared = compareKeys.includes(r.key);
      const nextCompare = isCompared ? compareKeys.filter((k) => k !== r.key) : [...compareKeys, r.key].slice(-6);
      return {
        key: r.key,
        label: r.label,
        values: values(r.agg),
        drillHref: r.isLeaf ? null : viewParams({path: nextPath.join('>'), compare: null}),
        projectHref: r.isLeaf && r.projectId ? `/admin/projects/${r.projectId}` : null,
        projectsHref: r.isLeaf && r.projectId ? `/admin/projects/${r.projectId}` : `/admin/projects?${projectListParams(filters, dim, nextPath).toString()}`,
        compareHref: viewParams({compare: nextCompare.join('|') || null}),
        isCompared,
      };
    });

  const pv = pivot(d.rows, d.scoped, dim, depth, pivotBy, measure, filters.basis);
  const stacked = pv.matrix.map((m) => ({label: m.label, ...Object.fromEntries(pv.columns.map((c, i) => [c.key, m.cells[i] ?? 0]))}));
  const opts = filterOptions(all);

  const data: ExplorerData = {
    dimension: dim,
    dimensionLabel: DIMENSIONS[dim].label,
    levelLabel: d.levelLabel,
    nextLevelLabel: depth + 1 < levels.length ? levels[depth + 1] : null,
    measure,
    chart,
    pivotBy,
    measures: MEASURE_KEYS.map((k) => ({key: k, label: MEASURES[k].label, kind: MEASURES[k].kind, definition: MEASURES[k].definition})),
    dimensions: (Object.keys(DIMENSIONS) as DimensionKey[]).map((k) => ({key: k, label: DIMENSIONS[k].label, href: viewParams({dim: k, path: null, compare: null})})),
    breadcrumbs: [{label: `All · ${levels[0]}`, href: viewParams({path: null, compare: null})}, ...d.pathLabels.map((label, i) => ({label, href: viewParams({path: d.path.slice(0, i + 1).join('>'), compare: null})}))],
    rows,
    totals: values(d.total),
    pivot: {
      ...pv,
      matrix: pv.matrix.map((m) => ({...m, drillHref: rows.find((r) => r.key === m.key)?.drillHref ?? null})),
    },
    stacked,
    trend: trend(d.scoped, filters.basis, measure),
    compare: compareKeys
      .map((k) => d.rows.find((r) => r.key === k))
      .filter((r): r is (typeof d.rows)[number] => Boolean(r))
      .map((r) => ({label: r.label, values: values(r.agg)})),
    clearCompareHref: viewParams({compare: null}),
    projectsHref: `/admin/projects?${projectListParams(filters, dim, d.path).toString()}`,
    basisLabel: DATE_BASIS_LABEL[filters.basis],
    scopeCount: d.scoped.length,
    hasDemoData: d.scoped.some((f) => f.isDemo),
  };
  void aggregate;

  const fields: FilterField[] = [
    {key: 'q', label: 'Search', type: 'text', placeholder: 'Title, reference, village…'},
    {key: 'sector', label: 'Sector', type: 'multi', options: opts.sectors},
    {key: 'block', label: 'Block', type: 'multi', options: opts.blocks},
    {key: 'department', label: 'Department', type: 'multi', options: opts.departments, width: 240},
    {key: 'stage', label: 'Lifecycle stage', type: 'multi', options: opts.stages},
    {key: 'status', label: 'Status', type: 'multi', options: opts.statuses, width: 220},
    {key: 'readiness', label: 'Readiness', type: 'multi', options: opts.readiness.map((r) => ({...r, label: READINESS_LABEL[r.value] ?? r.value}))},
    {key: 'org', label: 'Partner organization', type: 'multi', options: opts.orgs, width: 240},
    {key: 'fy', label: 'Financial year', type: 'multi', options: opts.fys},
    {
      key: 'basis',
      label: 'Assign period by',
      type: 'select',
      placeholder: DATE_BASIS_LABEL.created,
      options: (Object.keys(DATE_BASIS_LABEL) as Array<keyof typeof DATE_BASIS_LABEL>).map((k) => ({value: k, label: DATE_BASIS_LABEL[k]})),
      width: 260,
    },
    {key: 'budgetMin', label: 'Min. estimated cost (₹)', type: 'number'},
    {key: 'budgetMax', label: 'Max. estimated cost (₹)', type: 'number'},
  ];

  return (
    <Layout
      height="auto"
      contentWidth={1440}
      content={
        <LayoutContent padding={6}>
          <VStack gap={5}>
            <PageHeader
              title="Analytics explorer"
              description="Drill from the district down to a single project along any dimension. Every bar, row and pivot cell opens the next level; every view can be exported."
              breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Analytics'}]}
              eyebrow={data.hasDemoData ? <DemoTag /> : undefined}
              actions={can(actor.role, 'report.generate') ? <ExportButtons endpoint="/api/reports/analytics" /> : undefined}
            />
            <UrlFilters fields={fields} resultCount={facts.length} resultLabel={`of ${all.length} projects match the filters`} />
            <AnalyticsExplorer data={data} />
          </VStack>
        </LayoutContent>
      }
    />
  );
}
