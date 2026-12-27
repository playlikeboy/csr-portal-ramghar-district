'use client';

import {useTransition} from 'react';
import Link from 'next/link';
import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {Breadcrumb, BreadcrumbItem} from '@/components/base/breadcrumb/breadcrumb';
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {ProgressBar} from '@/components/base/progress/progress';
import {SegmentedControl, SegmentedControlItem} from '@/components/base/segmented-control/segmented-control';
import {Select, SelectItem} from '@/components/base/select/select';
import {Spinner} from '@/components/base/spinner/spinner';
import {EmptyStateCard, SurfaceCard} from '@/components/ui/common';
import {ListPagination, usePagedList} from '@/components/ui/list-pagination';
import {HelpTip} from '@/components/guide/help-tip';
import {formatINR, formatINRCompact, formatNumber} from '@/lib/format';
import {cx} from '@/utils/cx';
import type {ExplorerData, MeasureDef} from './types';
import {BarView, DonutView, StackedView, TrendView, CompareView} from './charts';

export function fmtMeasure(v: number | null | undefined, kind: MeasureDef['kind'], compact = true): string {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  if (kind === 'money') return compact ? formatINRCompact(v) : formatINR(v);
  if (kind === 'percent') return `${(v * 100).toFixed(1)}%`;
  return formatNumber(v);
}

const MONEY_ORDER = ['estimatedBudget', 'approvedBudget', 'csrCommitment', 'fundsReleased', 'expenditureReported', 'expenditureVerified', 'otherSchemeFunding'];

export function AnalyticsExplorer({data}: {data: ExplorerData}) {
  const router = useRouter();
  const pathname = usePathname() ?? '/admin/analytics';
  const sp = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const go = (href: string) => startTransition(() => router.push(href, {scroll: false}));
  const setParam = (k: string, v: string | null) => {
    const p = new URLSearchParams(sp.toString());
    if (v) p.set(k, v);
    else p.delete(k);
    go(`${pathname}?${p.toString()}`);
  };
  const pagedRows = usePagedList(data.rows, 20);
  const measureDef = data.measures.find((m) => m.key === data.measure)!;
  const tableMeasures = ['count', ...MONEY_ORDER, 'targetBeneficiaries', 'milestoneCompletion', 'indicatorAchievement'].map(
    (k) => data.measures.find((m) => m.key === k)!,
  );

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      <SurfaceCard className="min-w-0">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex min-w-0 flex-wrap items-end gap-4">
            <div className="flex w-full min-w-0 flex-col gap-1 sm:w-auto">
              <span className="text-caption-1-medium text-text-secondary">Explore by</span>
              <div className="max-w-full overflow-x-auto">
              <SegmentedControl
                aria-label="Dimension"
                selectedKeys={new Set([data.dimension])}
                onSelectionChange={(keys) => {
                  const v = String([...keys][0] ?? '');
                  const found = data.dimensions.find((d) => d.key === v);
                  if (found) go(found.href);
                }}
              >
                {data.dimensions.map((d) => (
                  <SegmentedControlItem key={d.key} id={d.key}>
                    {d.label}
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
              </div>
            </div>

            <Select
              label="Measure"
              size="sm"
              selectedKey={data.measure}
              onSelectionChange={(k) => setParam('measure', k === 'estimatedBudget' ? null : String(k ?? ''))}
              className="w-full sm:w-64"
            >
              {data.measures.map((m) => (
                <SelectItem key={m.key} id={m.key}>
                  {m.label}
                </SelectItem>
              ))}
            </Select>

            <div className="flex w-full min-w-0 flex-col gap-1 sm:w-auto">
              <span className="text-caption-1-medium text-text-secondary">Chart</span>
              <div className="max-w-full overflow-x-auto">
              <SegmentedControl
                aria-label="Chart type"
                selectedKeys={new Set([data.chart])}
                onSelectionChange={(keys) => {
                  const v = String([...keys][0] ?? 'bar');
                  setParam('chart', v === 'bar' ? null : v);
                }}
              >
                <SegmentedControlItem id="bar">Ranked bars</SegmentedControlItem>
                <SegmentedControlItem id="stacked">Stacked</SegmentedControlItem>
                <SegmentedControlItem id="donut">Share</SegmentedControlItem>
              </SegmentedControl>
              </div>
            </div>

            {isPending ? <Spinner size="sm" aria-label="Loading view" /> : null}
          </div>

          <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-t border-separator-border pt-3">
            <div className="min-w-0 max-w-full overflow-x-auto">
            <Breadcrumb>
              {data.breadcrumbs.map((b, i) => (
                <BreadcrumbItem
                  key={b.href}
                  href={i < data.breadcrumbs.length - 1 ? b.href : undefined}
                  current={i === data.breadcrumbs.length - 1}
                  onClick={i < data.breadcrumbs.length - 1 ? () => go(b.href) : undefined}
                >
                  {b.label}
                </BreadcrumbItem>
              ))}
            </Breadcrumb>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-caption-1-regular text-text-secondary">
                Showing {data.levelLabel.toLowerCase()}
                {data.nextLevelLabel ? ` · click to drill into ${data.nextLevelLabel.toLowerCase()}` : ' · click a project to open it'}
              </span>
              <ButtonLink href={data.projectsHref} size="small" variant="secondary">
                View {data.scopeCount} projects
              </ButtonLink>
            </div>
            </div>
          </div>
        </div>
      </SurfaceCard>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {tableMeasures.map((m) => (
          <div
            key={m.key}
            className={cx(
              'flex min-w-0 flex-col justify-between gap-1 overflow-hidden rounded-none border p-3.5',
              m.key === data.measure
                ? 'border-accent-500 bg-accent-50/40 dark:bg-accent-950/30'
                : 'border-border-button-default bg-background-primary-default',
            )}
          >
            <div className="flex items-center gap-1">
              <span className="truncate text-caption-1-medium text-text-secondary">{m.label}</span>
              <HelpTip label={m.label}>{m.definition}</HelpTip>
            </div>
            <span className="break-words font-mono text-body-1-semibold text-text-primary tabular-nums sm:text-title-3-semibold">{fmtMeasure(data.totals[m.key], m.kind)}</span>
          </div>
        ))}
      </div>

      {data.rows.length === 0 ? (
        <EmptyStateCard
          title="No projects match these filters"
          description="Remove a filter or go back up the drill path."
          action={
            <ButtonLink href={data.breadcrumbs[0].href} variant="primary" size="small">
              Back to the top level
            </ButtonLink>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <SurfaceCard>
              <div className="flex flex-col gap-3">
                <div>
                  <h3 className="text-headline-medium text-text-primary">
                    {measureDef.label} by {data.levelLabel.toLowerCase()}
                  </h3>
                  <p className="text-caption-1-regular text-text-secondary">{measureDef.definition}</p>
                </div>
                {data.chart === 'donut' ? (
                  <DonutView rows={data.rows} measure={measureDef} onSelect={(h) => go(h)} />
                ) : data.chart === 'stacked' ? (
                  <StackedView data={data.stacked} columns={data.pivot.columns} measure={measureDef} />
                ) : (
                  <BarView rows={data.rows} measure={measureDef} onSelect={(h) => go(h)} />
                )}
              </div>
            </SurfaceCard>

            <SurfaceCard>
              <div className="flex flex-col gap-3">
                <div>
                  <h3 className="text-headline-medium text-text-primary">Trend by financial-year quarter</h3>
                  <p className="text-caption-1-regular text-text-secondary">
                    {measureDef.label} for the current scope. Period assigned by: {data.basisLabel.toLowerCase()}.
                  </p>
                </div>
                {data.trend.length ? (
                  <TrendView data={data.trend} measure={measureDef} />
                ) : (
                  <EmptyStateCard title="No dated records in scope" />
                )}
              </div>
            </SurfaceCard>
          </div>

          <SurfaceCard padding="none">
            <div className="border-b border-separator-border px-5 py-4">
              <h3 className="text-headline-medium text-text-primary">{data.levelLabel} breakdown</h3>
              <p className="text-caption-1-regular text-text-secondary">
                Sorted by {measureDef.label.toLowerCase()}. Financial categories are separate columns and are never added together.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-start text-body-2-regular">
                <thead>
                  <tr className="border-b border-border-table bg-background-secondary-default">
                    <th className="px-4 py-2.5 text-start text-caption-1-semibold text-text-secondary">{data.levelLabel}</th>
                    {tableMeasures.map((m) => (
                      <th key={m.key} className="px-3 py-2.5 text-start text-caption-1-semibold whitespace-nowrap text-text-secondary">
                        {m.label}
                      </th>
                    ))}
                    <th className="px-4 py-2.5 text-end text-caption-1-semibold text-text-secondary">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-separator-border">
                  {pagedRows.items.map((r) => (
                    <tr key={r.key} className="hover:bg-background-secondary-default/60">
                      <td className="px-4 py-2.5 font-medium">
                        {r.drillHref ? (
                          <button type="button" onClick={() => go(r.drillHref!)} className="cursor-pointer text-start text-accent-600 hover:underline">
                            {r.label}
                          </button>
                        ) : (
                          <Link href={r.projectHref ?? r.projectsHref} className="text-accent-600 hover:underline">
                            {r.label}
                          </Link>
                        )}
                      </td>
                      {tableMeasures.map((m) => (
                        <td key={m.key} className="px-3 py-2.5 whitespace-nowrap">
                          {m.kind === 'percent' && r.values[m.key] !== null ? (
                            <div className="w-28">
                              <ProgressBar aria-label={m.label} value={Math.round((r.values[m.key] ?? 0) * 100)} showValueLabel />
                            </div>
                          ) : (
                            <span className={cx('font-mono tabular-nums', m.key === data.measure && 'font-semibold')}>
                              {fmtMeasure(r.values[m.key], m.kind)}
                            </span>
                          )}
                        </td>
                      ))}
                      <td className="px-4 py-2.5 text-end">
                        <div className="inline-flex gap-1">
                          {r.drillHref ? (
                            <Button size="xs" variant={r.isCompared ? 'primary' : 'ghost'} onClick={() => go(r.compareHref)}>
                              {r.isCompared ? 'Comparing' : 'Compare'}
                            </Button>
                          ) : null}
                          <ButtonLink size="xs" variant="ghost" href={r.projectHref ?? r.projectsHref}>
                            {r.projectHref ? 'Open' : 'Projects'}
                          </ButtonLink>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-border-table bg-background-secondary-default font-semibold">
                    <td className="px-4 py-2.5">Total (distinct projects)</td>
                    {tableMeasures.map((m) => (
                      <td key={m.key} className="px-3 py-2.5 font-mono tabular-nums">
                        {fmtMeasure(data.totals[m.key], m.kind)}
                      </td>
                    ))}
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
            <div className="px-5 pb-4">
              <ListPagination
                page={pagedRows.page}
                totalPages={pagedRows.totalPages}
                total={pagedRows.total}
                pageSize={pagedRows.pageSize}
                onChange={pagedRows.setPage}
              />
            </div>
          </SurfaceCard>

          {data.compare.length > 0 ? (
            <SurfaceCard>
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-headline-medium text-text-primary">Comparison</h3>
                    <p className="text-caption-1-regular text-text-secondary">{data.compare.map((c) => c.label).join(' vs ')}</p>
                  </div>
                  <Button size="small" variant="secondary" onClick={() => go(data.clearCompareHref)}>
                    Clear comparison
                  </Button>
                </div>
                {data.compare.length >= 2 ? (
                  <CompareView items={data.compare} measures={data.measures.filter((m) => MONEY_ORDER.includes(m.key))} />
                ) : (
                  <p className="text-body-2-regular text-text-secondary">Tick “Compare” on one more row to see them side by side.</p>
                )}
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-start text-body-2-regular">
                    <thead>
                      <tr className="border-b border-border-table bg-background-secondary-default">
                        <th className="px-3 py-2 text-start text-caption-1-semibold text-text-secondary">Measure</th>
                        {data.compare.map((c) => (
                          <th key={c.label} className="px-3 py-2 text-start text-caption-1-semibold text-text-secondary">
                            {c.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-separator-border">
                      {tableMeasures.map((m) => (
                        <tr key={m.key}>
                          <td className="px-3 py-2">{m.label}</td>
                          {data.compare.map((c) => (
                            <td key={c.label} className="px-3 py-2 font-mono tabular-nums">
                              {fmtMeasure(c.values[m.key], m.kind, false)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </SurfaceCard>
          ) : null}

          <SurfaceCard padding="none">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-separator-border px-5 py-4">
              <div>
                <h3 className="text-headline-medium text-text-primary">
                  Pivot: {data.levelLabel.toLowerCase()} × {data.pivotBy === 'stage' ? 'lifecycle stage' : 'sector'}
                </h3>
                <p className="text-caption-1-regular text-text-secondary">Cells show {measureDef.label.toLowerCase()}.</p>
              </div>
              <SegmentedControl
                aria-label="Pivot columns"
                selectedKeys={new Set([data.pivotBy])}
                onSelectionChange={(keys) => {
                  const v = String([...keys][0] ?? 'stage');
                  setParam('pivot', v === 'stage' ? null : v);
                }}
              >
                <SegmentedControlItem id="stage">By stage</SegmentedControlItem>
                <SegmentedControlItem id="sector">By sector</SegmentedControlItem>
              </SegmentedControl>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-start text-body-2-regular">
                <thead>
                  <tr className="border-b border-border-table bg-background-secondary-default">
                    <th className="px-4 py-2.5 text-start text-caption-1-semibold text-text-secondary">{data.levelLabel}</th>
                    {data.pivot.columns.map((c) => (
                      <th key={c.key} className="px-3 py-2.5 text-start text-caption-1-semibold whitespace-nowrap text-text-secondary">
                        {c.label}
                      </th>
                    ))}
                    <th className="px-4 py-2.5 text-end text-caption-1-semibold text-text-secondary">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-separator-border">
                  {data.pivot.matrix.map((m) => (
                    <tr key={m.key}>
                      <td className="px-4 py-2.5">
                        {m.drillHref ? (
                          <Link href={m.drillHref} className="text-accent-600 hover:underline">
                            {m.label}
                          </Link>
                        ) : (
                          m.label
                        )}
                      </td>
                      {m.cells.map((v, i) => (
                        <td key={data.pivot.columns[i].key} className={cx('px-3 py-2.5 font-mono tabular-nums', !v && 'text-text-tertiary')}>
                          {v ? fmtMeasure(v, measureDef.kind) : '·'}
                        </td>
                      ))}
                      <td className="px-4 py-2.5 text-end font-mono font-semibold tabular-nums">{fmtMeasure(m.total, measureDef.kind)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-border-table bg-background-secondary-default font-semibold">
                    <td className="px-4 py-2.5">Total</td>
                    {data.pivot.columnTotals.map((v, i) => (
                      <td key={data.pivot.columns[i].key} className="px-3 py-2.5 font-mono tabular-nums">
                        {fmtMeasure(v, measureDef.kind)}
                      </td>
                    ))}
                    <td className="px-4 py-2.5 text-end font-mono tabular-nums">{fmtMeasure(data.pivot.grandTotal, measureDef.kind)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </SurfaceCard>
        </>
      )}

      <SurfaceCard tone="muted">
        <div className="flex flex-col gap-3">
          <h3 className="text-headline-medium text-text-primary">Definitions</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.measures.map((m) => (
              <div key={m.key}>
                <div className="text-body-2-medium font-semibold text-text-primary">{m.label}</div>
                <div className="text-caption-1-regular text-text-secondary">{m.definition}</div>
              </div>
            ))}
          </div>
          <p className="text-caption-1-regular text-text-tertiary">
            Source: Ramgarh CSR Connect project bank — department submissions, partner reports and district verification records. Figures describe
            reported outputs and do not by themselves establish causal social impact.
          </p>
        </div>
      </SurfaceCard>
    </div>
  );
}
