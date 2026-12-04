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
import {parsePublicFilters, searchPublicProjects, getImpactAnalytics, PUBLIC_SORTS} from '@/server/services/public';
import {SECTOR_META, formatINR, formatINRCompact, formatNumber, formatDate, DEMO_LABEL} from '@/lib/format';
import {STATUS_META} from '@/server/workflow';
import {Band, SectorBadge} from '@/components/public/blocks';
import {PageHeader, ProjectStatusBadge} from '@/components/ui/common';
import {ProjectFilters, type FacetDef} from '@/components/public/project-filters';
import {HBarChart} from '@/components/public/charts';
import {SECTOR_COLOR_VAR} from '@/components/map/colors';
import {ShareButton} from '@/components/public/share-button';

export const metadata: Metadata = {title: 'Impact dashboard'};
export const dynamic = 'force-dynamic';

const FIN_DEFS = [
  {key: 'estimated', label: 'Estimated project cost', def: 'Department estimates at proposal stage. Not money available.'},
  {key: 'approved', label: 'Approved project cost', def: 'Cost recorded in the competent-authority decision.'},
  {key: 'commit', label: 'CSR commitment documented', def: 'Amounts written in recorded partnership agreements.'},
  {key: 'released', label: 'Funds released by partner', def: 'Releases reported by the CSR partner to the agency (not via the portal).'},
  {key: 'reported', label: 'Expenditure reported', def: 'Spending claimed by the implementing agency, before checks.'},
  {key: 'verified', label: 'Expenditure verified', def: 'Spending checked by the district team against evidence.'},
  {key: 'other', label: 'Other scheme funding', def: 'Government scheme funds converged into the same project.'},
] as const;

export default async function ImpactPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const f = parsePublicFilters(await searchParams);
  const [a, res] = await Promise.all([getImpactAnalytics(f), searchPublicProjects(f)]);

  const facets: FacetDef[] = [
    {key: 'sector', label: 'Sector', options: res.facets.sector.map((o) => ({...o, label: SECTOR_META[o.value as keyof typeof SECTOR_META].label}))},
    {key: 'block', label: 'Block', options: res.facets.block},
    {key: 'panchayat', label: 'Panchayat', options: res.facets.panchayat},
    {key: 'dept', label: 'Department', options: res.facets.dept},
    {key: 'status', label: 'Stage', options: res.facets.status.map((o) => ({...o, label: STATUS_META[o.value as keyof typeof STATUS_META].label}))},
  ];

  const crumbs: Array<{label: string; href?: string}> = [{label: 'Home', href: '/'}, {label: 'Impact', href: a.level === 'district' ? undefined : '/impact'}];
  if (a.level !== 'district') crumbs.push({label: `${f.block[0]} block`, href: a.level === 'panchayat' ? `/impact?block=${encodeURIComponent(f.block[0])}` : undefined});
  if (a.level === 'panchayat') crumbs.push({label: `${f.panchayat[0]} panchayat`});
  const geoTitle = a.level === 'district' ? 'By block' : a.level === 'block' ? 'By panchayat' : 'By village';
  const geoHint = a.level === 'panchayat' ? 'Select a village to see its projects.' : `Select a bar or row to drill into that ${a.level === 'district' ? 'block' : 'panchayat'}.`;
  const sectorQs = (s: string) => {
    const p = new URLSearchParams();
    if (f.block.length) p.set('block', f.block.join(','));
    if (f.panchayat.length) p.set('panchayat', f.panchayat.join(','));
    p.set('sector', s);
    return p.toString();
  };

  return (
    <Band padding={6}>
      <PageHeader
        title={a.level === 'district' ? 'District impact dashboard' : a.level === 'block' ? `${f.block[0]} block — impact` : `${f.panchayat[0]} panchayat — impact`}
        description="Drill from district to block, panchayat and individual project. Every figure has a definition. Financial categories are kept separate and never added together."
        breadcrumbs={crumbs}
        actions={
          <>
            <ShareButton label="Share this view" />
            <Button label="Reports & downloads" href="/reports" />
          </>
        }
      />
      {a.anyDemo ? <Banner status="warning" title={DEMO_LABEL} description="All figures are generated for demonstration and must not be quoted as district statistics." /> : null}
      <ProjectFilters facets={facets} state={{q: f.q, sort: f.sort, view: 'grid', selected: {sector: f.sector, block: f.block, panchayat: f.panchayat, dept: f.dept, status: f.status}}} sorts={PUBLIC_SORTS} total={res.total} totalAll={res.totalAll} showView={false} />

      {a.total === 0 ? (
        <Card>
          <EmptyState title="No projects in this selection" description="Remove a filter to widen the selection." actions={<Button label="Back to district view" href="/impact" />} />
        </Card>
      ) : (
        <>
          <Grid columns={{minWidth: 200, repeat: 'fit'}} gap={3}>
            <Card>
              <VStack gap={1}>
                <Text type="supporting">Projects in selection</Text>
                <Text size="3xl" weight="bold" hasTabularNumbers>
                  {formatNumber(a.total)}
                </Text>
                <Text type="supporting" size="xsm">
                  of {formatNumber(a.totalAll)} published projects
                </Text>
              </VStack>
            </Card>
            <Card>
              <VStack gap={1}>
                <Text type="supporting">Target beneficiaries</Text>
                <Text size="3xl" weight="bold" hasTabularNumbers>
                  {formatNumber(a.beneficiaries)}
                </Text>
                <Text type="supporting" size="xsm">
                  Department estimates; may overlap across projects.
                </Text>
              </VStack>
            </Card>
            <Card>
              <VStack gap={1}>
                <Text type="supporting">Under implementation</Text>
                <Text size="3xl" weight="bold" hasTabularNumbers>
                  {formatNumber(a.byStatus.filter((s) => s.status === 'IMPLEMENTATION' || s.status === 'DELAYED').reduce((x, s) => x + s.projects, 0))}
                </Text>
                <Text type="supporting" size="xsm">
                  Including {formatNumber(a.byStatus.find((s) => s.status === 'DELAYED')?.projects ?? 0)} delayed
                </Text>
              </VStack>
            </Card>
            <Card>
              <VStack gap={1}>
                <Text type="supporting">Completed</Text>
                <Text size="3xl" weight="bold" hasTabularNumbers>
                  {formatNumber(a.byStatus.filter((s) => s.status === 'COMPLETED' || s.status === 'CLOSED').reduce((x, s) => x + s.projects, 0))}
                </Text>
                <Text type="supporting" size="xsm">
                  Completed or formally closed
                </Text>
              </VStack>
            </Card>
          </Grid>

          <Card padding={5}>
            <VStack gap={3}>
              <Heading level={2}>Financial categories</Heading>
              <Text type="supporting" as="p">
                Seven separate measures. They describe different stages and are not additive. The portal records reported figures; it does not hold or move funds.
              </Text>
              <Grid columns={{minWidth: 210, repeat: 'fill'}} gap={4}>
                {FIN_DEFS.map((d) => (
                  <VStack key={d.key} gap={0.5}>
                    <Text type="supporting" size="sm">
                      {d.label}
                    </Text>
                    <Text size="xl" weight="bold" hasTabularNumbers>
                      {formatINRCompact(a.finance[d.key])}
                    </Text>
                    <Text type="supporting" size="xsm" as="p">
                      {d.def}
                    </Text>
                  </VStack>
                ))}
              </Grid>
              {a.finance.reported > 0 ? (
                <VStack gap={1}>
                  <ProgressBar label="Share of reported expenditure verified" value={Math.round((a.finance.verified / a.finance.reported) * 100)} hasValueLabel variant="success" />
                  <Text type="supporting" size="xsm">
                    Verified ÷ reported expenditure. A low share means reports are awaiting district checks, not that money is missing.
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
                <HBarChart label={`Projects ${geoTitle.toLowerCase()}`} data={a.geo.filter((g) => g.projects > 0 || a.level === 'district').map((g) => ({label: g.label, value: g.projects, href: g.href}))} />
                <Table density="compact">
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>{a.level === 'district' ? 'Block' : a.level === 'block' ? 'Panchayat' : 'Village'}</TableHeaderCell>
                      <TableHeaderCell>Projects</TableHeaderCell>
                      <TableHeaderCell>Est. cost</TableHeaderCell>
                      <TableHeaderCell>CSR committed</TableHeaderCell>
                      <TableHeaderCell>Beneficiaries</TableHeaderCell>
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
                  <Heading level={2}>By sector</Heading>
                  <Text type="supporting" size="sm">
                    Estimated cost vs CSR committed
                  </Text>
                </HStack>
                <HBarChart
                  kind="inr"
                  label="Estimated cost and CSR commitment by sector"
                  series={['Estimated cost', 'CSR committed']}
                  data={a.bySector.map((s) => ({label: SECTOR_META[s.sector].label, value: s.estimated, value2: s.commitment, color: SECTOR_COLOR_VAR[s.sector], href: `/impact?${sectorQs(s.sector)}`}))}
                />
                <Table density="compact">
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Sector</TableHeaderCell>
                      <TableHeaderCell>Projects</TableHeaderCell>
                      <TableHeaderCell>Est. cost</TableHeaderCell>
                      <TableHeaderCell>Verified spend</TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {a.bySector.map((s) => (
                      <TableRow key={s.sector}>
                        <TableCell>
                          <Link href={`/impact?${sectorQs(s.sector)}`}>{SECTOR_META[s.sector].label}</Link>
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
                <Heading level={2}>By lifecycle stage</Heading>
                <HBarChart
                  label="Projects by stage"
                  data={a.byStatus
                    .filter((s) => s.projects > 0)
                    .map((s) => ({label: STATUS_META[s.status].label, value: s.projects, href: `/projects?status=${s.status}${f.block.length ? `&block=${encodeURIComponent(f.block.join(','))}` : ''}`}))}
                />
                <Text type="supporting" size="xsm">
                  Select a bar to list those projects.
                </Text>
              </VStack>
            </Card>

            <Card padding={5}>
              <VStack gap={3}>
                <Heading level={2}>By department</Heading>
                <HBarChart label="Projects by department" data={a.byDepartment.map((d) => ({label: d.name, value: d.projects, href: `/impact?dept=${d.id}${f.block.length ? `&block=${encodeURIComponent(f.block.join(','))}` : ''}`}))} />
              </VStack>
            </Card>
          </Grid>

          <Card padding={5}>
            <VStack gap={3}>
              <Heading level={2}>Outcome indicators</Heading>
              <Text type="supporting" as="p">
                Latest reviewed observation for each indicator. Targets are targets, not results. Each row states what is counted, how and from what source.
              </Text>
              {a.indicators.length === 0 ? (
                <Text type="supporting">No reviewed indicator observations in this selection yet.</Text>
              ) : (
                <Table density="balanced">
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Indicator</TableHeaderCell>
                      <TableHeaderCell>Project</TableHeaderCell>
                      <TableHeaderCell>Baseline</TableHeaderCell>
                      <TableHeaderCell>Latest actual</TableHeaderCell>
                      <TableHeaderCell>Target</TableHeaderCell>
                      <TableHeaderCell>Period · method · source</TableHeaderCell>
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
                            <SectorBadge sector={i.sector} />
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
                            {i.periodStart ? `${formatDate(i.periodStart)}–${formatDate(i.periodEnd)}` : 'No reviewed period'} · {i.methodology} · {i.evidenceSource ?? i.source ?? '—'}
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
              <Heading level={2}>Projects in this selection</Heading>
              <Table density="compact" hasHover>
                <TableHeader>
                  <TableRow>
                    <TableHeaderCell>Project</TableHeaderCell>
                    <TableHeaderCell>Stage</TableHeaderCell>
                    <TableHeaderCell>Est. cost</TableHeaderCell>
                    <TableHeaderCell>CSR committed</TableHeaderCell>
                    <TableHeaderCell>Exp. reported</TableHeaderCell>
                    <TableHeaderCell>Exp. verified</TableHeaderCell>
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
                        <ProjectStatusBadge status={p.status} />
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
