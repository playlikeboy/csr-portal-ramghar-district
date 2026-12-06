import type {Metadata} from 'next';
import {Grid} from '@astryxdesign/core/Grid';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {Heading} from '@astryxdesign/core/Heading';
import {Card} from '@astryxdesign/core/Card';
import {Banner} from '@astryxdesign/core/Banner';
import {Link} from '@astryxdesign/core/Link';
import {Button} from '@astryxdesign/core/Button';
import {ProgressBar} from '@/components/ui/progress';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {parsePublicFilters, searchPublicProjects, getImpactAnalytics, filtersToParams} from '@/server/services/public';
import {formatINR, formatINRCompact, formatNumber, formatDate, DEMO_LABEL} from '@/lib/format';
import {STATUS_META} from '@/server/workflow';
import {Band, SectorBadge} from '@/components/public/blocks';
import {PageHeader, ProjectStatusBadge} from '@/components/ui/common';
import {ProjectFilters} from '@/components/public/project-filters';
import {facetDefs, filterState, localizedSorts, MORE_FACETS} from '../projects/facets';
import {HBarChart} from '@/components/public/charts';
import {SECTOR_COLOR_VAR} from '@/components/map/colors';
import {ShareButton} from '@/components/public/share-button';
import {fmt, getT} from '@/lib/i18n/server';
import {publicPageMetadata} from '@/lib/seo-server';
import {JsonLd} from '@/components/seo/json-ld';
import {breadcrumbJsonLd} from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('impact', '/impact');
}
export const dynamic = 'force-dynamic';

/** Money measures, in display order. Labels and definitions come from the dictionary (explore.impact.fin). */
const FIN_KEYS = ['estimated', 'approved', 'commit', 'released', 'reported', 'verified', 'other'] as const;

export default async function ImpactPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const f = parsePublicFilters(await searchParams);
  const [a, res, t] = await Promise.all([getImpactAnalytics(f), searchPublicProjects(f), getT()]);
  const c = t.explore.impact;
  const tx = t.tax;

  const facets = facetDefs(t, res.facets, ['sector', 'block', 'panchayat', 'village', 'status', 'funding'], MORE_FACETS.filter((k) => k !== 'funding'));

  const crumbs: Array<{label: string; href?: string}> = [{label: t.common.home, href: '/'}, {label: c.crumb, href: a.level === 'district' ? undefined : '/impact'}];
  if (a.level !== 'district') crumbs.push({label: fmt(tx.blockSuffix, {name: f.block[0]}), href: a.level === 'panchayat' ? `/impact?block=${encodeURIComponent(f.block[0])}` : undefined});
  if (a.level === 'panchayat') crumbs.push({label: fmt(tx.panchayatSuffix, {name: f.panchayat[0]})});
  const geoTitle = a.level === 'district' ? c.geoByBlock : a.level === 'block' ? c.geoByPanchayat : c.geoByVillage;
  const geoHint = a.level === 'panchayat' ? c.geoHintVillage : a.level === 'district' ? c.geoHintBlock : c.geoHintPanchayat;
  const sectorQs = (s: string) => {
    const p = filtersToParams(f, ['sector', 'page', 'view']);
    p.set('sector', s);
    return p.toString();
  };
  const withQs = (extra: Record<string, string>, omit: string[] = []) => {
    const p = filtersToParams(f, ['page', 'view', ...omit]);
    for (const [k, v] of Object.entries(extra)) p.set(k, v);
    return p.toString();
  };
  const sm = a.summary;
  const SUMMARY_COLS = [
    {key: 'commit', label: c.sum.commit},
    {key: 'released', label: c.sum.released},
    {key: 'reported', label: c.sum.reported},
    {key: 'verified', label: c.sum.verified},
  ] as const;

  return (
    <Band padding={6}>
      <JsonLd data={breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: c.crumb}])} />
      <PageHeader
        title={a.level === 'district' ? c.titleDistrict : a.level === 'block' ? fmt(c.titleBlock, {name: f.block[0]}) : fmt(c.titlePanchayat, {name: f.panchayat[0]})}
        description={c.description}
        breadcrumbs={crumbs}
        actions={
          <>
            <ShareButton label={t.explore.share.shareView} />
            <Button label={c.reports} href="/reports" />
          </>
        }
      />
      {a.anyDemo ? <Banner status="warning" title={DEMO_LABEL} description={c.demoBanner} /> : null}
      <ProjectFilters facets={facets} state={filterState(f, 'grid')} sorts={localizedSorts(t)} total={res.total} totalAll={res.totalAll} showView={false} />

      {a.total === 0 ? (
        <Card>
          <EmptyState title={c.emptyTitle} description={c.emptyText} actions={<Button label={c.backToDistrict} href="/impact" />} />
        </Card>
      ) : (
        <>
          <Grid columns={{minWidth: 200, repeat: 'fit'}} gap={3}>
            <Card>
              <VStack gap={1}>
                <Text type="supporting">{c.kpiSelection}</Text>
                <Text size="3xl" weight="bold" hasTabularNumbers>
                  {formatNumber(a.total)}
                </Text>
                <Text type="supporting" size="xsm">
                  {fmt(c.kpiOf, {n: formatNumber(a.totalAll)})}
                </Text>
              </VStack>
            </Card>
            <Card>
              <VStack gap={1}>
                <Text type="supporting">{c.kpiPeople}</Text>
                <Text size="3xl" weight="bold" hasTabularNumbers>
                  {formatNumber(a.beneficiaries)}
                </Text>
                <Text type="supporting" size="xsm">
                  {c.kpiPeopleDef}
                </Text>
              </VStack>
            </Card>
            <Card>
              <VStack gap={1}>
                <Text type="supporting">{c.kpiOngoing}</Text>
                <Text size="3xl" weight="bold" hasTabularNumbers>
                  {formatNumber(a.byStatus.filter((s) => s.status === 'IMPLEMENTATION' || s.status === 'DELAYED').reduce((x, s) => x + s.projects, 0))}
                </Text>
                <Text type="supporting" size="xsm">
                  {fmt(c.kpiDelayed, {n: formatNumber(a.byStatus.find((s) => s.status === 'DELAYED')?.projects ?? 0)})}
                </Text>
              </VStack>
            </Card>
            <Card>
              <VStack gap={1}>
                <Text type="supporting">{c.kpiCompleted}</Text>
                <Text size="3xl" weight="bold" hasTabularNumbers>
                  {formatNumber(a.byStatus.filter((s) => s.status === 'COMPLETED' || s.status === 'CLOSED').reduce((x, s) => x + s.projects, 0))}
                </Text>
                <Text type="supporting" size="xsm">
                  {c.kpiCompletedDef}
                </Text>
              </VStack>
            </Card>
          </Grid>

          <Card padding={5}>
            <VStack gap={4}>
              <VStack gap={1}>
                <Heading level={2}>{c.summaryTitle}</Heading>
                <Text type="supporting" as="p">
                  {c.summaryText}
                </Text>
              </VStack>
              <Grid columns={{minWidth: 140, max: 4, repeat: 'fill'}} gap={4}>
                {[
                  {label: c.approvedProjects, value: formatNumber(sm.total.approved), href: `/projects?${withQs({})}`},
                  {label: c.ongoing, value: formatNumber(sm.total.ongoing), href: `/projects?${withQs({schedule: 'ON_TRACK,DELAYED'}, ['schedule'])}`},
                  {label: c.completed, value: formatNumber(sm.total.completed), href: `/projects?${withQs({schedule: 'COMPLETED'}, ['schedule'])}`},
                  {label: c.delayed, value: formatNumber(sm.total.delayed), href: `/projects?${withQs({schedule: 'DELAYED'}, ['schedule'])}`},
                  ...SUMMARY_COLS.map((c) => ({label: c.label, value: formatINRCompact(sm.total[c.key]), href: undefined})),
                ].map((k) => (
                  <VStack key={k.label} gap={0.5}>
                    <Text type="supporting" size="sm">
                      {k.label}
                    </Text>
                    <Text size="xl" weight="bold" hasTabularNumbers>
                      {k.value}
                    </Text>
                    {k.href ? (
                      <Link href={k.href} type="supporting">
                        {c.seeProjects}
                      </Link>
                    ) : null}
                  </VStack>
                ))}
              </Grid>
              <VStack gap={5}>
                {[
                  {title: c.byYear, first: c.year, rows: sm.byYear, link: (k: string) => (k === '—' ? null : `/impact?${withQs({fy: k}, ['fy'])}`)},
                  {title: c.byBlockTitle, first: c.block, rows: sm.byBlock, link: (k: string) => `/impact?${withQs({block: k}, ['block', 'panchayat', 'village'])}`},
                ].map((tb) => (
                  <VStack key={tb.title} gap={2}>
                    <Heading level={3}>{tb.title}</Heading>
                    <Table density="compact">
                      <TableHeader>
                        <TableRow>
                          <TableHeaderCell>{tb.first}</TableHeaderCell>
                          <TableHeaderCell>{c.approvedCol}</TableHeaderCell>
                          <TableHeaderCell>{c.doneCol}</TableHeaderCell>
                          {SUMMARY_COLS.map((c) => (
                            <TableHeaderCell key={c.key}>{c.label}</TableHeaderCell>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {tb.rows.map((r) => {
                          const href = tb.link(r.key);
                          return (
                            <TableRow key={r.key}>
                              <TableCell>{href ? <Link href={href}>{r.label}</Link> : r.label}</TableCell>
                              <TableCell>
                                <Text hasTabularNumbers>{r.approved}</Text>
                              </TableCell>
                              <TableCell>
                                <Text hasTabularNumbers>{r.completed}</Text>
                              </TableCell>
                              {SUMMARY_COLS.map((c) => (
                                <TableCell key={c.key}>
                                  <Text hasTabularNumbers>{formatINRCompact(r[c.key])}</Text>
                                </TableCell>
                              ))}
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </VStack>
                ))}
              </VStack>
            </VStack>
          </Card>

          <Card padding={5}>
            <VStack gap={3}>
              <Heading level={2}>{c.finTitle}</Heading>
              <Text type="supporting" as="p">
                {c.finText}
              </Text>
              <Grid columns={{minWidth: 210, repeat: 'fill'}} gap={4}>
                {FIN_KEYS.map((k) => (
                  <VStack key={k} gap={0.5}>
                    <Text type="supporting" size="sm">
                      {c.fin[k].label}
                    </Text>
                    <Text size="xl" weight="bold" hasTabularNumbers>
                      {formatINRCompact(a.finance[k])}
                    </Text>
                    <Text type="supporting" size="xsm" as="p">
                      {c.fin[k].def}
                    </Text>
                  </VStack>
                ))}
              </Grid>
              {a.finance.reported > 0 ? (
                <VStack gap={1}>
                  <ProgressBar label={c.verifiedShare} value={Math.round((a.finance.verified / a.finance.reported) * 100)} hasValueLabel variant="success" />
                  <Text type="supporting" size="xsm">
                    {c.verifiedShareNote}
                  </Text>
                </VStack>
              ) : null}
            </VStack>
          </Card>

          <Grid columns={{minWidth: 420, repeat: 'fit'}} gap={4} align="start">
            <Card padding={5}>
              <VStack gap={3}>
                <HStack hAlign="between" wrap="wrap" gap={2}>
                  <Heading level={2}>{geoTitle}</Heading>
                  <Text type="supporting" size="sm">
                    {geoHint}
                  </Text>
                </HStack>
                <HBarChart label={fmt(c.geoChart, {by: geoTitle.toLowerCase()})} data={a.geo.filter((g) => g.projects > 0 || a.level === 'district').map((g) => ({label: g.label, value: g.projects, href: g.href}))} />
                <Table density="compact">
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>{a.level === 'district' ? c.block : a.level === 'block' ? c.panchayat : c.village}</TableHeaderCell>
                      <TableHeaderCell>{c.colProjects}</TableHeaderCell>
                      <TableHeaderCell>{c.colCost}</TableHeaderCell>
                      <TableHeaderCell>{c.colCommit}</TableHeaderCell>
                      <TableHeaderCell>{c.colPeople}</TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {a.geo.map((g) => (
                      <TableRow key={g.key}>
                        <TableCell>
                          <Link href={g.href}>{g.label}</Link>
                          {g.secondary ? <Text type="supporting" size="xsm">{` ${g.secondary}`}</Text> : null}
                        </TableCell>
                        <TableCell>
                          <Text hasTabularNumbers>{g.projects}</Text>
                        </TableCell>
                        <TableCell>
                          <Text hasTabularNumbers>{formatINRCompact(g.estimated)}</Text>
                        </TableCell>
                        <TableCell>
                          <Text hasTabularNumbers>{formatINRCompact(g.commitment)}</Text>
                        </TableCell>
                        <TableCell>
                          <Text hasTabularNumbers>{formatNumber(g.beneficiaries)}</Text>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </VStack>
            </Card>

            <Card padding={5}>
              <VStack gap={3}>
                <HStack hAlign="between" wrap="wrap" gap={2}>
                  <Heading level={2}>{c.bySector}</Heading>
                  <Text type="supporting" size="sm">
                    {c.bySectorHint}
                  </Text>
                </HStack>
                <HBarChart
                  kind="inr"
                  label={c.bySectorChart}
                  series={[c.seriesCost, c.seriesCommit]}
                  data={a.bySector.map((s) => ({label: tx.sectors[s.sector].label, value: s.estimated, value2: s.commitment, color: SECTOR_COLOR_VAR[s.sector], href: `/impact?${sectorQs(s.sector)}`}))}
                />
                <Table density="compact">
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>{c.colSector}</TableHeaderCell>
                      <TableHeaderCell>{c.colProjects}</TableHeaderCell>
                      <TableHeaderCell>{c.colCost}</TableHeaderCell>
                      <TableHeaderCell>{c.colVerified}</TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {a.bySector.map((s) => (
                      <TableRow key={s.sector}>
                        <TableCell>
                          <Link href={`/impact?${sectorQs(s.sector)}`}>{tx.sectors[s.sector].label}</Link>
                        </TableCell>
                        <TableCell>
                          <Text hasTabularNumbers>{s.projects}</Text>
                        </TableCell>
                        <TableCell>
                          <Text hasTabularNumbers>{formatINRCompact(s.estimated)}</Text>
                        </TableCell>
                        <TableCell>
                          <Text hasTabularNumbers>{formatINRCompact(s.verified)}</Text>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </VStack>
            </Card>

            <Card padding={5}>
              <VStack gap={3}>
                <Heading level={2}>{c.byStage}</Heading>
                <HBarChart
                  label={c.byStageChart}
                  data={a.byStatus
                    .filter((s) => s.projects > 0)
                    .map((s) => ({label: tx.status[s.status] ?? STATUS_META[s.status].label, value: s.projects, href: `/projects?${withQs({status: s.status}, ['status'])}`}))}
                />
                <Text type="supporting" size="xsm">
                  {c.byStageHint}
                </Text>
              </VStack>
            </Card>

            <Card padding={5}>
              <VStack gap={3}>
                <Heading level={2}>{c.byDept}</Heading>
                <HBarChart label={c.byDeptChart} data={a.byDepartment.map((d) => ({label: d.name, value: d.projects, href: `/impact?${withQs({dept: d.id}, ['dept'])}`}))} />
              </VStack>
            </Card>
          </Grid>

          <Card padding={5}>
            <VStack gap={3}>
              <Heading level={2}>{c.indicatorsTitle}</Heading>
              <Text type="supporting" as="p">
                {c.indicatorsText}
              </Text>
              {a.indicators.length === 0 ? (
                <Text type="supporting">{c.noIndicators}</Text>
              ) : (
                <Table density="balanced">
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>{c.colIndicator}</TableHeaderCell>
                      <TableHeaderCell>{c.colProject}</TableHeaderCell>
                      <TableHeaderCell>{c.colBaseline}</TableHeaderCell>
                      <TableHeaderCell>{c.colActual}</TableHeaderCell>
                      <TableHeaderCell>{c.colTarget}</TableHeaderCell>
                      <TableHeaderCell>{c.colMeta}</TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {a.indicators.map((i) => (
                      <TableRow key={i.id}>
                        <TableCell>
                          <VStack gap={0}>
                            <Text weight="semibold">{i.name}</Text>
                            <Text type="supporting" size="xsm">
                              {i.definition}
                            </Text>
                          </VStack>
                        </TableCell>
                        <TableCell>
                          <VStack gap={0.5}>
                            <Link href={`/projects/${i.projectSlug}`}>{i.projectTitle}</Link>
                            <SectorBadge sector={i.sector} t={t} />
                          </VStack>
                        </TableCell>
                        <TableCell>
                          <Text hasTabularNumbers>
                            {formatNumber(i.baseline)} {i.unit}
                          </Text>
                        </TableCell>
                        <TableCell>
                          <Text hasTabularNumbers weight="semibold">
                            {i.actual === null ? '—' : `${formatNumber(i.actual)} ${i.unit}`}
                          </Text>
                        </TableCell>
                        <TableCell>
                          <Text hasTabularNumbers>
                            {formatNumber(i.target)} {i.unit}
                          </Text>
                        </TableCell>
                        <TableCell>
                          <Text type="supporting" size="xsm">
                            {i.periodStart ? `${formatDate(i.periodStart)}–${formatDate(i.periodEnd)}` : c.noPeriod} · {i.methodology} · {i.evidenceSource ?? i.source ?? '—'}
                          </Text>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </VStack>
          </Card>

          <Card padding={5}>
            <VStack gap={3}>
              <Heading level={2}>{c.projectsTitle}</Heading>
              <Table density="compact" hasHover>
                <TableHeader>
                  <TableRow>
                    <TableHeaderCell>{c.colProject}</TableHeaderCell>
                    <TableHeaderCell>{c.colStage}</TableHeaderCell>
                    <TableHeaderCell>{c.colCost}</TableHeaderCell>
                    <TableHeaderCell>{c.colCommit}</TableHeaderCell>
                    <TableHeaderCell>{c.colReported}</TableHeaderCell>
                    <TableHeaderCell>{c.colChecked}</TableHeaderCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {a.projects.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>
                        <VStack gap={0}>
                          <Link href={`/projects/${p.slug}`}>{p.title}</Link>
                          <Text type="supporting" size="xsm">
                            {[p.village, p.panchayat, p.blockName].filter(Boolean).join(', ')}
                          </Text>
                        </VStack>
                      </TableCell>
                      <TableCell>
                        <ProjectStatusBadge status={p.status} label={tx.status[p.status]} />
                      </TableCell>
                      <TableCell>
                        <Text hasTabularNumbers>{formatINR(p.estimatedBudget)}</Text>
                      </TableCell>
                      <TableCell>
                        <Text hasTabularNumbers>{formatINR(p.fin.commit)}</Text>
                      </TableCell>
                      <TableCell>
                        <Text hasTabularNumbers>{formatINR(p.fin.reported)}</Text>
                      </TableCell>
                      <TableCell>
                        <Text hasTabularNumbers>{formatINR(p.fin.verified)}</Text>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </VStack>
          </Card>
        </>
      )}
    </Band>
  );
}
