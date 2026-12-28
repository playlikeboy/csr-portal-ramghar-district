import type {Metadata} from 'next';
import Link from 'next/link';
import {ViewTabs} from '@/components/admin/view-tabs';
import {GroupedBars} from '@/components/monitoring/charts';
import {FinancialReviewButtons} from '@/components/monitoring/review-actions';
import {FilterBar} from '@/components/partners/filter-bar';
import {Paginator} from '@/components/partners/paginator';
import {facetCounts, getMany, getOne, getPage, matchesAny, paginate, PAGE_SIZE, textMatch, withParams, type SearchParams} from '@/components/partners/params';
import {AlertBanner, DemoTag, EmptyStateCard, KpiTile, PageHeader, SurfaceCard, ToneChip} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {FINANCIAL_CATEGORIES, SECTOR_META, formatDate, formatINR, formatINRCompact} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import type {Sector} from '@/server/db/schema';
import {can} from '@/server/rbac';
import {listFinancialReports, type FinancialRow} from '@/server/services/monitoring-review';

export const metadata: Metadata = {title: 'Financials'};

type CategoryKey = (typeof FINANCIAL_CATEGORIES)[number]['key'];
const CATEGORY_KEYS: CategoryKey[] = FINANCIAL_CATEGORIES.map((c) => c.key);
const CAT = Object.fromEntries(FINANCIAL_CATEGORIES.map((c) => [c.key, c])) as Record<CategoryKey, {key: CategoryKey; label: string; help: string}>;
const STATUS_TONE = {SUBMITTED: 'info', ACCEPTED: 'cyan', RETURNED: 'warning', VERIFIED: 'success'} as const;
const STATUS_LABEL = {SUBMITTED: 'Awaiting review', ACCEPTED: 'Accepted', RETURNED: 'Returned', VERIFIED: 'Verified'} as const;
const GROUPS = {sector: 'Sector', block: 'Block', org: 'Agency', dept: 'Department', project: 'Project'} as const;
type GroupKey = keyof typeof GROUPS;

const fy = (d: string) => {
  const y = Number(d.slice(0, 4));
  const start = Number(d.slice(5, 7)) >= 4 ? y : y - 1;
  return `FY ${start}-${String((start + 1) % 100).padStart(2, '0')}`;
};
const n = (v: string | null | undefined) => (v === null || v === undefined ? null : Number(v));

function projectFigures(rows: FinancialRow[]) {
  const latest = new Map<string, FinancialRow>();
  for (const r of rows) {
    const cur = latest.get(r.projectId);
    if (!cur || r.periodEnd > cur.periodEnd) latest.set(r.projectId, r);
  }
  return [...latest.values()].map((r) => ({
    row: r,
    values: {
      estimatedBudget: n(r.estimatedBudget),
      approvedBudget: n(r.approvedBudget),
      csrCommitment: n(r.csrCommitment),
      fundsReleased: n(r.fundsReleased),
      expenditureReported: n(r.expenditureReported),
      expenditureVerified: r.status === 'VERIFIED' ? n(r.expenditureVerified) : null,
      otherSchemeFunding: n(r.otherSchemeFunding),
    } as Record<CategoryKey, number | null>,
  }));
}

const variance = (r: FinancialRow) => {
  const rep = n(r.expenditureReported);
  const ver = r.status === 'VERIFIED' ? n(r.expenditureVerified) : null;
  if (rep === null || ver === null || rep === 0) return null;
  return Math.round(((rep - ver) / rep) * 100);
};

export default async function FinancialsPage({searchParams}: {searchParams: Promise<SearchParams>}) {
  const actor = await requirePageActor({workspace: 'admin', permission: 'financial.view_all'});
  const sp = await searchParams;
  const base = '/admin/financials';
  const all = await listFinancialReports();
  const canReview = can(actor.role, 'financial.review');

  const f = {
    q: getOne(sp, 'q'),
    status: getMany(sp, 'status'),
    sector: getMany(sp, 'sector'),
    block: getMany(sp, 'block'),
    org: getMany(sp, 'org'),
    dept: getMany(sp, 'dept'),
    period: getMany(sp, 'period'),
    project: getMany(sp, 'project'),
    variance: getMany(sp, 'variance'),
  };
  const varianceBand = (r: FinancialRow) => {
    const v = variance(r);
    return v === null ? 'UNVERIFIED' : v <= 0 ? 'NONE' : v <= 10 ? 'LOW' : 'HIGH';
  };
  const pass = (r: FinancialRow, skip?: keyof typeof f) =>
    (skip === 'q' || textMatch(f.q, r.projectTitle, r.projectRef, r.organizationName, r.otherSchemeName)) &&
    (skip === 'status' || matchesAny(r.status, f.status)) &&
    (skip === 'sector' || matchesAny(r.sector, f.sector)) &&
    (skip === 'block' || matchesAny(r.blockName, f.block)) &&
    (skip === 'org' || matchesAny(r.organizationId ?? '', f.org)) &&
    (skip === 'dept' || matchesAny(r.departmentId, f.dept)) &&
    (skip === 'period' || matchesAny(fy(r.periodEnd), f.period)) &&
    (skip === 'project' || matchesAny(r.projectId, f.project)) &&
    (skip === 'variance' || matchesAny(varianceBand(r), f.variance));
  const rows = all.filter((r) => pass(r));
  const fc = (k: keyof typeof f, pick: (r: FinancialRow) => string | null) =>
    facetCounts(
      all.filter((r) => pass(r, k)),
      pick,
    );
  const stC = fc('status', (r) => r.status);
  const sC = fc('sector', (r) => r.sector);
  const bC = fc('block', (r) => r.blockName);
  const oC = fc('org', (r) => r.organizationId);
  const dC = fc('dept', (r) => r.departmentId);
  const pC = fc('period', (r) => fy(r.periodEnd));
  const prC = fc('project', (r) => r.projectId);
  const vC = fc('variance', varianceBand);
  const uniq = <K extends string>(pairs: Array<[K, string]>) => [...new Map(pairs).entries()];
  const orgs = uniq(all.filter((r) => r.organizationId).map((r) => [r.organizationId!, r.organizationName ?? 'Agency']));
  const depts = uniq(all.map((r) => [r.departmentId, r.departmentName]));
  const projects = uniq(all.map((r) => [r.projectId, `${r.projectRef} · ${r.projectTitle}`]));
  const blocks = [...new Set(all.map((r) => r.blockName))].sort();
  const periods = [...new Set(all.map((r) => fy(r.periodEnd)))].sort().reverse();

  const figures = projectFigures(rows);
  const totals = Object.fromEntries(
    CATEGORY_KEYS.map((k) => {
      const vals = figures.map((p) => p.values[k]).filter((v): v is number => v !== null);
      return [k, {sum: vals.reduce((s, v) => s + v, 0), projects: vals.length}];
    }),
  ) as Record<CategoryKey, {sum: number; projects: number}>;

  const groupBy: GroupKey = (Object.keys(GROUPS) as GroupKey[]).find((g) => g === getOne(sp, 'group')) ?? 'sector';
  const groupOf = (r: FinancialRow): [string, string, string] => {
    switch (groupBy) {
      case 'sector':
        return [r.sector, SECTOR_META[r.sector as Sector]?.label ?? r.sector, 'sector'];
      case 'block':
        return [r.blockName, r.blockName, 'block'];
      case 'org':
        return [r.organizationId ?? '-', r.organizationName ?? 'Unassigned', 'org'];
      case 'dept':
        return [r.departmentId, r.departmentName, 'dept'];
      default:
        return [r.projectId, r.projectRef, 'project'];
    }
  };
  const chartKeys: CategoryKey[] = ['approvedBudget', 'csrCommitment', 'fundsReleased', 'expenditureReported', 'expenditureVerified'];
  const groups = new Map<string, {label: string; param: string; values: Record<string, number>}>();
  for (const p of figures) {
    const [key, label, param] = groupOf(p.row);
    const g = groups.get(key) ?? {label, param, values: {}};
    for (const k of chartKeys) g.values[k] = (g.values[k] ?? 0) + (p.values[k] ?? 0);
    groups.set(key, g);
  }
  const chartData = [...groups.entries()].map(([key, g]) => ({label: g.label, href: withParams(base, sp, {[g.param]: key}), ...g.values}));

  const pendingReview = rows.filter((r) => r.status === 'SUBMITTED').length;
  const highVariance = rows.filter((r) => varianceBand(r) === 'HIGH').length;
  const {items, page, totalItems} = paginate(rows, getPage(sp));

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        title="Financials"
        description="Seven separate financial categories, tracked from budget to verified expenditure. Categories mean different things and are never added together."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Financials'}]}
      />

      <AlertBanner
        tone="info"
        title="How these figures are counted"
        description="Each financial report states cumulative figures to date, so totals use the latest report per project. Verified expenditure counts only reports a reviewer has verified. The portal records figures — it never handles money."
      />

      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {CATEGORY_KEYS.map((k) => (
          <KpiTile
            key={k}
            label={CAT[k].label}
            value={formatINRCompact(totals[k].sum)}
            definition={`${CAT[k].help} (${totals[k].projects} project${totals[k].projects === 1 ? '' : 's'})`}
          />
        ))}
      </div>

      <FilterBar
        resultCount={rows.length}
        searchLabel="Search project, agency or scheme"
        facets={[
          {
            key: 'status',
            label: 'Report status',
            options: (Object.keys(STATUS_LABEL) as Array<keyof typeof STATUS_LABEL>).map((s) => ({
              value: s,
              label: STATUS_LABEL[s],
              count: stC[s] ?? 0,
            })),
          },
          {key: 'period', label: 'Financial year', options: periods.map((p) => ({value: p, label: p, count: pC[p] ?? 0}))},
          {key: 'sector', label: 'Sector', options: Object.entries(SECTOR_META).map(([v, m]) => ({value: v, label: m.label, count: sC[v] ?? 0}))},
          {key: 'block', label: 'Block', options: blocks.map((b) => ({value: b, label: b, count: bC[b] ?? 0}))},
          {key: 'org', label: 'Agency', options: orgs.map(([id, l]) => ({value: id, label: l, count: oC[id] ?? 0}))},
          {key: 'dept', label: 'Department', options: depts.map(([id, l]) => ({value: id, label: l, count: dC[id] ?? 0}))},
          {key: 'project', label: 'Project', options: projects.map(([id, l]) => ({value: id, label: l, count: prC[id] ?? 0}))},
          {
            key: 'variance',
            label: 'Variance',
            options: [
              {value: 'HIGH', label: 'Over 10% unverified', count: vC.HIGH ?? 0},
              {value: 'LOW', label: 'Up to 10%', count: vC.LOW ?? 0},
              {value: 'NONE', label: 'Fully verified', count: vC.NONE ?? 0},
              {value: 'UNVERIFIED', label: 'Not yet verified', count: vC.UNVERIFIED ?? 0},
            ],
          },
        ]}
      />

      <SurfaceCard
        className="min-w-0"
        title={`Budget to verified expenditure, by ${GROUPS[groupBy].toLowerCase()}`}
        action={
          <span className="text-body-2-regular text-text-secondary">
            {pendingReview} awaiting review · {highVariance} with variance over 10%
          </span>
        }
      >
        <div className="flex min-w-0 flex-col gap-3">
          <ViewTabs
            current={groupBy}
            views={(Object.keys(GROUPS) as GroupKey[]).map((g) => ({
              value: g,
              label: `By ${GROUPS[g].toLowerCase()}`,
              href: withParams(base, sp, {group: g === 'sector' ? undefined : g}),
            }))}
          />
          <div className="w-full min-w-0 overflow-x-auto">
            <GroupedBars
              data={chartData}
              series={chartKeys.map((k) => ({key: k, label: CAT[k].label}))}
              height={260}
              caption="Bars are side by side, never stacked: each category is a different stage. Click a group to drill down."
            />
          </div>
        </div>
      </SurfaceCard>

      <SurfaceCard padding="none" className="min-w-0 overflow-hidden">
        {items.length === 0 ? (
          <div className="p-4">
            <EmptyStateCard title="No financial reports match these filters" description="Agencies submit financial reports from their workspace." />
          </div>
        ) : (
          <div className="min-w-0 overflow-x-auto">
          <SimpleTable headers={['Project / period', 'Approved budget', 'CSR commitment', 'Released', 'Reported spend', 'Verified spend', 'Other scheme', 'Status']}>
            {items.map((r) => {
              const v = variance(r);
              return (
                <SimpleRow key={r.id}>
                  <SimpleCell>
                    <div className="flex flex-col gap-0.5">
                      <Link href={`/admin/projects/${r.projectId}`} className="text-body-medium text-text-brand hover:underline">
                        {r.projectRef}
                      </Link>
                      <span className="text-body-2-regular text-text-primary">{r.projectTitle}</span>
                      <span className="text-caption-1-regular text-text-secondary">
                        {r.organizationName ?? '—'} · {formatDate(r.periodStart)} – {formatDate(r.periodEnd)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Link href={withParams(base, sp, {block: r.blockName})} className="text-caption-1-medium text-text-brand hover:underline">
                          {r.blockName}
                        </Link>
                        {r.isDemo ? <DemoTag compact /> : null}
                      </div>
                    </div>
                  </SimpleCell>
                  <SimpleCell className="tabular-nums">{formatINR(r.approvedBudget)}</SimpleCell>
                  <SimpleCell className="tabular-nums">{formatINR(r.csrCommitment)}</SimpleCell>
                  <SimpleCell className="tabular-nums">{formatINR(r.fundsReleased)}</SimpleCell>
                  <SimpleCell className="tabular-nums">{formatINR(r.expenditureReported)}</SimpleCell>
                  <SimpleCell>
                    <div className="flex flex-col items-start gap-1">
                      <span className="tabular-nums">{r.status === 'VERIFIED' ? formatINR(r.expenditureVerified) : '—'}</span>
                      {v !== null ? (
                        <ToneChip
                          tone={v === 0 ? 'success' : v <= 10 ? 'warning' : 'danger'}
                          label={v === 0 ? 'No variance' : v < 0 ? `Verified ${-v}% above reported` : `${v}% unverified`}
                        />
                      ) : null}
                    </div>
                  </SimpleCell>
                  <SimpleCell>
                    <div className="flex flex-col">
                      <span className="tabular-nums">{formatINR(r.otherSchemeFunding)}</span>
                      {r.otherSchemeName ? <span className="text-caption-1-regular text-text-secondary">{r.otherSchemeName}</span> : null}
                    </div>
                  </SimpleCell>
                  <SimpleCell>
                    <div className="flex flex-col items-start gap-1.5">
                      <ToneChip tone={STATUS_TONE[r.status]} label={STATUS_LABEL[r.status]} />
                      {r.reviewComment ? <span className="text-caption-1-regular text-text-secondary">{r.reviewComment}</span> : null}
                      {canReview && (r.status === 'SUBMITTED' || r.status === 'ACCEPTED') ? (
                        <FinancialReviewButtons
                          reportId={r.id}
                          context={`${r.projectRef} · ${formatDate(r.periodStart)} – ${formatDate(r.periodEnd)}`}
                          reported={r.expenditureReported}
                          released={r.fundsReleased}
                        />
                      ) : null}
                    </div>
                  </SimpleCell>
                </SimpleRow>
              );
            })}
          </SimpleTable>
          </div>
        )}
      </SurfaceCard>

      <Paginator page={page} totalItems={totalItems} pageSize={PAGE_SIZE} />

      <SurfaceCard tone="muted" title="Category definitions">
        <div className="flex flex-col gap-1.5 text-body-2-regular text-text-secondary">
          {CATEGORY_KEYS.map((k) => (
            <p key={k}>
              <strong className="font-medium text-text-primary">{CAT[k].label}:</strong> {CAT[k].help}
            </p>
          ))}
        </div>
      </SurfaceCard>
    </div>
  );
}
