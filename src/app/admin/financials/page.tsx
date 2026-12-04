import type {Metadata} from 'next';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Link} from '@astryxdesign/core/Link';
import {Badge} from '@astryxdesign/core/Badge';
import {Banner} from '@astryxdesign/core/Banner';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {requirePageActor} from '@/server/authz';
import {can} from '@/server/rbac';
import {listFinancialReports, type FinancialRow} from '@/server/services/monitoring-review';
import {FINANCIAL_CATEGORIES, SECTOR_META, formatDate, formatINR, formatINRCompact} from '@/lib/format';
import type {Sector} from '@/server/db/schema';
import {DemoTag, KpiTile, PageHeader} from '@/components/ui/common';
import {ViewTabs} from '@/components/admin/view-tabs';
import {FilterBar} from '@/components/partners/filter-bar';
import {Paginator} from '@/components/partners/paginator';
import {facetCounts, getMany, getOne, getPage, matchesAny, paginate, PAGE_SIZE, textMatch, withParams, type SearchParams} from '@/components/partners/params';
import {GroupedBars} from '@/components/monitoring/charts';
import {FinancialReviewButtons} from '@/components/monitoring/review-actions';

export const metadata: Metadata = {title: 'Financials'};

type CategoryKey = (typeof FINANCIAL_CATEGORIES)[number]['key'];
const CATEGORY_KEYS: CategoryKey[] = FINANCIAL_CATEGORIES.map((c) => c.key);
const CAT = Object.fromEntries(FINANCIAL_CATEGORIES.map((c) => [c.key, c])) as Record<CategoryKey, {key: CategoryKey; label: string; help: string}>;
const STATUS_TONE = {SUBMITTED: 'info', ACCEPTED: 'teal', RETURNED: 'warning', VERIFIED: 'success'} as const;
const STATUS_LABEL = {SUBMITTED: 'Awaiting review', ACCEPTED: 'Accepted', RETURNED: 'Returned', VERIFIED: 'Verified'} as const;
const GROUPS = {sector: 'Sector', block: 'Block', org: 'Agency', dept: 'Department', project: 'Project'} as const;
type GroupKey = keyof typeof GROUPS;

/** Indian financial year label for a date, e.g. 2026-05-10 → "FY 2026-27". */
const fy = (d: string) => {
  const y = Number(d.slice(0, 4));
  const start = Number(d.slice(5, 7)) >= 4 ? y : y - 1;
  return `FY ${start}-${String((start + 1) % 100).padStart(2, '0')}`;
};
const n = (v: string | null | undefined) => (v === null || v === undefined ? null : Number(v));

/**
 * Per-project figures. Financial reports carry cumulative-to-date figures, so the latest report per project
 * is used (never a sum of reports). Budgets come from the project record. Categories are never added together.
 */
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
    return v === null ? 'UNVERIFIED' : v === 0 ? 'NONE' : v <= 10 ? 'LOW' : 'HIGH';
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
  const fc = (k: keyof typeof f, pick: (r: FinancialRow) => string | null) => facetCounts(all.filter((r) => pass(r, k)), pick);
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
    <VStack gap={5} padding={6}>
      <PageHeader
        title="Financials"
        description="Seven separate financial categories, tracked from budget to verified expenditure. Categories mean different things and are never added together."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Financials'}]}
      />
      <Banner
        status="info"
        title="How these figures are counted"
        description="Each financial report states cumulative figures to date, so totals use the latest report per project. Verified expenditure counts only reports a reviewer has verified. The portal records figures — it never handles money."
      />
      <Grid columns={{minWidth: 190, repeat: 'fit'}} gap={3}>
        {CATEGORY_KEYS.map((k) => (
          <KpiTile key={k} label={CAT[k].label} value={formatINRCompact(totals[k].sum)} definition={`${CAT[k].help} (${totals[k].projects} project${totals[k].projects === 1 ? '' : 's'})`} />
        ))}
      </Grid>
      <FilterBar
        resultCount={rows.length}
        searchLabel="Search project, agency or scheme"
        facets={[
          {key: 'status', label: 'Report status', options: (Object.keys(STATUS_LABEL) as Array<keyof typeof STATUS_LABEL>).map((s) => ({value: s, label: STATUS_LABEL[s], count: stC[s] ?? 0}))},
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
      <Card>
        <VStack gap={3}>
          <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
            <Heading level={3}>Budget to verified expenditure, by {GROUPS[groupBy].toLowerCase()}</Heading>
            <Text type="supporting" size="sm">
              {pendingReview} awaiting review · {highVariance} with variance over 10%
            </Text>
          </HStack>
          <ViewTabs current={groupBy} views={(Object.keys(GROUPS) as GroupKey[]).map((g) => ({value: g, label: `By ${GROUPS[g].toLowerCase()}`, href: withParams(base, sp, {group: g === 'sector' ? undefined : g})}))} />
          <GroupedBars
            data={chartData}
            series={chartKeys.map((k) => ({key: k, label: CAT[k].label}))}
            caption="Bars are side by side, never stacked: each category is a different stage. Click a group to drill down."
          />
        </VStack>
      </Card>
      <Card padding={0}>
        {items.length === 0 ? (
          <EmptyState title="No financial reports match these filters" description="Agencies submit financial reports from their workspace." />
        ) : (
          <Table density="compact" hasHover>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Project / period</TableHeaderCell>
                <TableHeaderCell>Approved budget</TableHeaderCell>
                <TableHeaderCell>CSR commitment</TableHeaderCell>
                <TableHeaderCell>Released</TableHeaderCell>
                <TableHeaderCell>Reported spend</TableHeaderCell>
                <TableHeaderCell>Verified spend</TableHeaderCell>
                <TableHeaderCell>Other scheme</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((r) => {
                const v = variance(r);
                return (
                  <TableRow key={r.id}>
                    <TableCell>
                      <VStack gap={0.5}>
                        <Link href={`/admin/projects/${r.projectId}`}>{r.projectRef}</Link>
                        <Text size="sm">{r.projectTitle}</Text>
                        <Text type="supporting" size="sm">
                          {r.organizationName ?? '—'} · {formatDate(r.periodStart)} – {formatDate(r.periodEnd)}
                        </Text>
                        <HStack gap={1}>
                          <Link href={withParams(base, sp, {block: r.blockName})}>{r.blockName}</Link>
                          {r.isDemo ? <DemoTag compact /> : null}
                        </HStack>
                      </VStack>
                    </TableCell>
                    <TableCell>
                      <Text hasTabularNumbers>{formatINR(r.approvedBudget)}</Text>
                    </TableCell>
                    <TableCell>
                      <Text hasTabularNumbers>{formatINR(r.csrCommitment)}</Text>
                    </TableCell>
                    <TableCell>
                      <Text hasTabularNumbers>{formatINR(r.fundsReleased)}</Text>
                    </TableCell>
                    <TableCell>
                      <Text hasTabularNumbers>{formatINR(r.expenditureReported)}</Text>
                    </TableCell>
                    <TableCell>
                      <VStack gap={0.5}>
                        <Text hasTabularNumbers>{r.status === 'VERIFIED' ? formatINR(r.expenditureVerified) : '—'}</Text>
                        {v !== null ? <Badge variant={v === 0 ? 'success' : v <= 10 ? 'warning' : 'error'} label={v === 0 ? 'No variance' : `${v}% unverified`} /> : null}
                      </VStack>
                    </TableCell>
                    <TableCell>
                      <VStack gap={0.5}>
                        <Text hasTabularNumbers>{formatINR(r.otherSchemeFunding)}</Text>
                        {r.otherSchemeName ? (
                          <Text type="supporting" size="sm">
                            {r.otherSchemeName}
                          </Text>
                        ) : null}
                      </VStack>
                    </TableCell>
                    <TableCell>
                      <VStack gap={1}>
                        <Badge variant={STATUS_TONE[r.status]} label={STATUS_LABEL[r.status]} />
                        {r.reviewComment ? (
                          <Text type="supporting" size="sm">
                            {r.reviewComment}
                          </Text>
                        ) : null}
                        {canReview && (r.status === 'SUBMITTED' || r.status === 'ACCEPTED') ? (
                          <FinancialReviewButtons reportId={r.id} context={`${r.projectRef} · ${formatDate(r.periodStart)} – ${formatDate(r.periodEnd)}`} reported={r.expenditureReported} released={r.fundsReleased} />
                        ) : null}
                      </VStack>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>
      <Paginator page={page} totalItems={totalItems} pageSize={PAGE_SIZE} />
      <Card variant="muted">
        <VStack gap={2}>
          <Heading level={3}>Category definitions</Heading>
          {CATEGORY_KEYS.map((k) => (
            <Text key={k} size="sm">
              <Text weight="medium" size="sm">
                {CAT[k].label}:
              </Text>{' '}
              {CAT[k].help}
            </Text>
          ))}
        </VStack>
      </Card>
    </VStack>
  );
}
