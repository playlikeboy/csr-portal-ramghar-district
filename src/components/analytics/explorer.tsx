'use client';

import {useTransition} from 'react';
import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Text} from '@astryxdesign/core/Text';
import {Heading} from '@astryxdesign/core/Heading';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {Selector} from '@astryxdesign/core/Selector';
import {Breadcrumbs, BreadcrumbItem} from '@astryxdesign/core/Breadcrumbs';
import {Table, TableHeader, TableBody, TableFooter, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {Link} from '@astryxdesign/core/Link';
import {Button} from '@astryxdesign/core/Button';
import {InfoTip} from '@astryxdesign/core/InfoTip';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Badge} from '@astryxdesign/core/Badge';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {Spinner} from '@astryxdesign/core/Spinner';
import {Divider} from '@astryxdesign/core/Divider';
import {formatINR, formatINRCompact, formatNumber} from '@/lib/format';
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
  const pathname = usePathname();
  const sp = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const go = (href: string) => startTransition(() => router.push(href, {scroll: false}));
  const setParam = (k: string, v: string | null) => {
    const p = new URLSearchParams(sp.toString());
    if (v) p.set(k, v);
    else p.delete(k);
    go(`${pathname}?${p.toString()}`);
  };
  const measureDef = data.measures.find((m) => m.key === data.measure)!;
  const tableMeasures = ['count', ...MONEY_ORDER, 'targetBeneficiaries', 'milestoneCompletion', 'indicatorAchievement'].map((k) => data.measures.find((m) => m.key === k)!);

  return (
    <VStack gap={5}>
      {/* Controls */}
      <Card>
        <VStack gap={3}>
          <HStack gap={4} wrap="wrap" vAlign="end">
            <VStack gap={1}>
              <Text type="label">Explore by</Text>
              <SegmentedControl label="Dimension" value={data.dimension} onChange={(v) => go(data.dimensions.find((d) => d.key === v)!.href)} size="sm">
                {data.dimensions.map((d) => (
                  <SegmentedControlItem key={d.key} value={d.key} label={d.label} />
                ))}
              </SegmentedControl>
            </VStack>
            <Selector
              label="Measure"
              size="sm"
              width={260}
              value={data.measure}
              onChange={(v) => setParam('measure', v === 'estimatedBudget' ? null : v)}
              options={data.measures.map((m) => ({value: m.key, label: m.label, description: m.definition}))}
            />
            <VStack gap={1}>
              <Text type="label">Chart</Text>
              <SegmentedControl label="Chart type" value={data.chart} onChange={(v) => setParam('chart', v === 'bar' ? null : v)} size="sm">
                <SegmentedControlItem value="bar" label="Ranked bars" />
                <SegmentedControlItem value="stacked" label="Stacked" />
                <SegmentedControlItem value="donut" label="Share" />
              </SegmentedControl>
            </VStack>
            {isPending ? <Spinner size="sm" aria-label="Loading view" /> : null}
          </HStack>
          <Divider />
          <HStack gap={2} vAlign="center" wrap="wrap" hAlign="between">
            <Breadcrumbs>
              {data.breadcrumbs.map((b, i) => (
                <BreadcrumbItem key={b.href} href={i < data.breadcrumbs.length - 1 ? b.href : undefined} onClick={i < data.breadcrumbs.length - 1 ? (e) => (e.preventDefault(), go(b.href)) : undefined}>
                  {b.label}
                </BreadcrumbItem>
              ))}
            </Breadcrumbs>
            <HStack gap={2} vAlign="center">
              <Text type="supporting" size="sm">
                Showing {data.levelLabel.toLowerCase()}
                {data.nextLevelLabel ? ` · click to drill into ${data.nextLevelLabel.toLowerCase()}` : ' · click a project to open it'}
              </Text>
              <Button size="sm" href={data.projectsHref} label={`View ${data.scopeCount} projects`} />
            </HStack>
          </HStack>
        </VStack>
      </Card>

      {/* KPIs for current scope */}
      <Grid columns={{minWidth: 175, repeat: 'fill'}} gap={2}>
        {tableMeasures.map((m) => (
          <Card key={m.key} variant={m.key === data.measure ? 'teal' : 'default'} padding={3}>
            <VStack gap={0.5}>
              <HStack gap={1} vAlign="center">
                <Text type="supporting" size="sm">
                  {m.label}
                </Text>
                <InfoTip content={m.definition} label={`About ${m.label}`} size="xsm" />
              </HStack>
              <Text size="xl" weight="semibold" hasTabularNumbers>
                {fmtMeasure(data.totals[m.key], m.kind)}
              </Text>
            </VStack>
          </Card>
        ))}
      </Grid>

      {data.rows.length === 0 ? (
        <Card>
          <EmptyState title="No projects match these filters" description="Remove a filter or go back up the drill path." actions={<Button href={data.breadcrumbs[0].href} label="Back to the top level" />} />
        </Card>
      ) : (
        <>
          <Grid columns={{minWidth: 420, repeat: 'fit'}} gap={4} align="stretch">
            <Card>
              <VStack gap={3}>
                <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                  <VStack gap={0}>
                    <Heading level={3}>
                      {measureDef.label} by {data.levelLabel.toLowerCase()}
                    </Heading>
                    <Text type="supporting" size="sm">
                      {measureDef.definition}
                    </Text>
                  </VStack>
                </HStack>
                {data.chart === 'donut' ? (
                  <DonutView rows={data.rows} measure={measureDef} onSelect={(h) => go(h)} />
                ) : data.chart === 'stacked' ? (
                  <StackedView data={data.stacked} columns={data.pivot.columns} measure={measureDef} />
                ) : (
                  <BarView rows={data.rows} measure={measureDef} onSelect={(h) => go(h)} />
                )}
              </VStack>
            </Card>
            <Card>
              <VStack gap={3}>
                <VStack gap={0}>
                  <Heading level={3}>Trend by financial-year quarter</Heading>
                  <Text type="supporting" size="sm">
                    {measureDef.label} for the current scope. Period assigned by: {data.basisLabel.toLowerCase()}.
                  </Text>
                </VStack>
                {data.trend.length ? <TrendView data={data.trend} measure={measureDef} /> : <EmptyState isCompact title="No dated records in scope" />}
              </VStack>
            </Card>
          </Grid>

          {/* Drill table */}
          <Card padding={0}>
            <VStack gap={0}>
              <HStack padding={4} hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                <VStack gap={0}>
                  <Heading level={3}>{data.levelLabel} breakdown</Heading>
                  <Text type="supporting" size="sm">
                    Sorted by {measureDef.label.toLowerCase()}. Financial categories are separate columns and are never added together. Tick rows to compare them.
                  </Text>
                </VStack>
              </HStack>
              <Table density="compact" hasHover textOverflow="truncate">
                <TableHeader>
                  <TableRow>
                    <TableHeaderCell>{data.levelLabel}</TableHeaderCell>
                    {tableMeasures.map((m) => (
                      <TableHeaderCell key={m.key}>{m.label}</TableHeaderCell>
                    ))}
                    <TableHeaderCell>Actions</TableHeaderCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.rows.map((r) => (
                    <TableRow key={r.key}>
                      <TableCell>
                        {r.drillHref ? (
                          <Link href={r.drillHref} onClick={(e) => (e.preventDefault(), go(r.drillHref!))}>
                            {r.label}
                          </Link>
                        ) : (
                          <Link href={r.projectHref ?? r.projectsHref}>{r.label}</Link>
                        )}
                      </TableCell>
                      {tableMeasures.map((m) => (
                        <TableCell key={m.key}>
                          {m.kind === 'percent' && r.values[m.key] !== null ? (
                            <ProgressBar label={m.label} isLabelHidden value={Math.round((r.values[m.key] ?? 0) * 100)} hasValueLabel />
                          ) : (
                            <Text hasTabularNumbers weight={m.key === data.measure ? 'semibold' : undefined}>
                              {fmtMeasure(r.values[m.key], m.kind)}
                            </Text>
                          )}
                        </TableCell>
                      ))}
                      <TableCell>
                        <HStack gap={1}>
                          {r.drillHref ? <Button size="sm" variant={r.isCompared ? 'primary' : 'ghost'} label={r.isCompared ? 'Comparing' : 'Compare'} onClick={() => go(r.compareHref)} /> : null}
                          <Button size="sm" variant="ghost" label={r.projectHref ? 'Open' : 'Projects'} href={r.projectHref ?? r.projectsHref} />
                        </HStack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell>
                      <Text weight="semibold">Total (distinct projects)</Text>
                    </TableCell>
                    {tableMeasures.map((m) => (
                      <TableCell key={m.key}>
                        <Text weight="semibold" hasTabularNumbers>
                          {fmtMeasure(data.totals[m.key], m.kind)}
                        </Text>
                      </TableCell>
                    ))}
                    <TableCell>{null}</TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </VStack>
          </Card>

          {data.compare.length > 0 ? (
            <Card>
              <VStack gap={3}>
                <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                  <VStack gap={0}>
                    <Heading level={3}>Comparison</Heading>
                    <Text type="supporting" size="sm">
                      {data.compare.map((c) => c.label).join(' vs ')}
                    </Text>
                  </VStack>
                  <Button size="sm" label="Clear comparison" onClick={() => go(data.clearCompareHref)} />
                </HStack>
                {data.compare.length >= 2 ? <CompareView items={data.compare} measures={data.measures.filter((m) => MONEY_ORDER.includes(m.key))} /> : <Text type="supporting">Tick “Compare” on one more row to see them side by side.</Text>}
                <Table density="compact">
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Measure</TableHeaderCell>
                      {data.compare.map((c) => (
                        <TableHeaderCell key={c.label}>{c.label}</TableHeaderCell>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tableMeasures.map((m) => (
                      <TableRow key={m.key}>
                        <TableCell>{m.label}</TableCell>
                        {data.compare.map((c) => (
                          <TableCell key={c.label}>
                            <Text hasTabularNumbers>{fmtMeasure(c.values[m.key], m.kind, false)}</Text>
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </VStack>
            </Card>
          ) : null}

          {/* Pivot */}
          <Card padding={0}>
            <VStack gap={0}>
              <HStack padding={4} hAlign="between" vAlign="end" wrap="wrap" gap={3}>
                <VStack gap={0}>
                  <Heading level={3}>
                    Pivot: {data.levelLabel.toLowerCase()} × {data.pivotBy === 'stage' ? 'lifecycle stage' : 'sector'}
                  </Heading>
                  <Text type="supporting" size="sm">
                    Cells show {measureDef.label.toLowerCase()}.
                  </Text>
                </VStack>
                <SegmentedControl label="Pivot columns" value={data.pivotBy} onChange={(v) => setParam('pivot', v === 'stage' ? null : v)} size="sm">
                  <SegmentedControlItem value="stage" label="By stage" />
                  <SegmentedControlItem value="sector" label="By sector" />
                </SegmentedControl>
              </HStack>
              <Table density="compact" dividers="grid">
                <TableHeader>
                  <TableRow>
                    <TableHeaderCell>{data.levelLabel}</TableHeaderCell>
                    {data.pivot.columns.map((c) => (
                      <TableHeaderCell key={c.key}>{c.label}</TableHeaderCell>
                    ))}
                    <TableHeaderCell>Total</TableHeaderCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.pivot.matrix.map((m) => (
                    <TableRow key={m.key}>
                      <TableCell>{m.drillHref ? <Link href={m.drillHref}>{m.label}</Link> : m.label}</TableCell>
                      {m.cells.map((v, i) => (
                        <TableCell key={data.pivot.columns[i].key}>
                          <Text hasTabularNumbers color={v ? undefined : 'disabled'}>
                            {v ? fmtMeasure(v, measureDef.kind) : '·'}
                          </Text>
                        </TableCell>
                      ))}
                      <TableCell>
                        <Text weight="semibold" hasTabularNumbers>
                          {fmtMeasure(m.total, measureDef.kind)}
                        </Text>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell>
                      <Text weight="semibold">Total</Text>
                    </TableCell>
                    {data.pivot.columnTotals.map((v, i) => (
                      <TableCell key={data.pivot.columns[i].key}>
                        <Text weight="semibold" hasTabularNumbers>
                          {fmtMeasure(v, measureDef.kind)}
                        </Text>
                      </TableCell>
                    ))}
                    <TableCell>
                      <Text weight="semibold" hasTabularNumbers>
                        {fmtMeasure(data.pivot.grandTotal, measureDef.kind)}
                      </Text>
                    </TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </VStack>
          </Card>
        </>
      )}

      <Card variant="muted">
        <VStack gap={2}>
          <HStack gap={2} vAlign="center">
            <Heading level={3}>Definitions</Heading>
            {data.hasDemoData ? <Badge variant="orange" label="Scope includes illustrative demo data" /> : null}
          </HStack>
          <Grid columns={{minWidth: 300, repeat: 'fill'}} gap={2}>
            {data.measures.map((m) => (
              <VStack key={m.key} gap={0}>
                <Text weight="semibold" size="sm">
                  {m.label}
                </Text>
                <Text type="supporting" size="sm">
                  {m.definition}
                </Text>
              </VStack>
            ))}
          </Grid>
          <Text type="supporting" size="sm">
            Source: Ramgarh CSR Connect project bank — department submissions, partner reports and district verification records. Figures describe reported outputs and do not by themselves establish causal social impact.
          </Text>
        </VStack>
      </Card>
    </VStack>
  );
}
