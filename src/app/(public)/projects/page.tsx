import type {Metadata} from 'next';
import {Grid} from '@astryxdesign/core/Grid';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {Link} from '@astryxdesign/core/Link';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {parsePublicFilters, searchPublicProjects, PUBLIC_SORTS, PAGE_SIZE, getBlocks} from '@/server/services/public';
import {SECTOR_META, READINESS_LABEL, formatINRCompact, formatNumber} from '@/lib/format';
import {STATUS_META} from '@/server/workflow';
import {Band, ProjectCard, SectorBadge} from '@/components/public/blocks';
import {ProjectFilters, type FacetDef} from '@/components/public/project-filters';
import {UrlPagination} from '@/components/public/url-pagination';
import {ProjectStatusBadge, DemoTag, PageHeader} from '@/components/ui/common';
import {DistrictMap} from '@/components/map/district-map';
import {toMapPoints} from '@/components/map/map-points';

export const metadata: Metadata = {title: 'Project directory'};
export const dynamic = 'force-dynamic';

export default async function ProjectsPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const sp = await searchParams;
  const f = parsePublicFilters(sp);
  const [res, blocks] = await Promise.all([searchPublicProjects(f), f.view === 'map' ? getBlocks() : Promise.resolve([])]);

  const facets: FacetDef[] = [
    {key: 'sector', label: 'Sector', options: res.facets.sector.map((o) => ({...o, label: SECTOR_META[o.value as keyof typeof SECTOR_META].label}))},
    {key: 'block', label: 'Block', options: res.facets.block},
    {key: 'panchayat', label: 'Panchayat', options: res.facets.panchayat},
    {key: 'dept', label: 'Department', options: res.facets.dept},
    {key: 'status', label: 'Stage', options: res.facets.status.map((o) => ({...o, label: STATUS_META[o.value as keyof typeof STATUS_META].label}))},
    {key: 'readiness', label: 'Readiness', options: res.facets.readiness.map((o) => ({...o, label: READINESS_LABEL[o.value] ?? o.value}))},
    {key: 'org', label: 'Partner organization', options: res.facets.org},
  ];

  return (
    <VStack gap={0}>
      <Band padding={6}>
        <PageHeader
          title="Project directory"
          description="Approved development projects across Ramgarh’s six blocks. Combine filters to drill down from district to block, panchayat and project. The URL keeps your filters, so you can share or bookmark any view."
          breadcrumbs={[{label: 'Home', href: '/'}, {label: 'Projects'}]}
          actions={<Button label="Download this list (CSV)" href={`/api/reports/public?report=portfolio&format=csv&${new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (v === undefined || k === 'page' || k === 'view' ? [] : [[k === 'dept' ? 'department' : k, Array.isArray(v) ? v.join(',') : v]]))).toString()}`} />}
        />
        <ProjectFilters
          facets={facets}
          state={{
            q: f.q,
            budgetMin: f.budgetMin,
            budgetMax: f.budgetMax,
            benMin: f.benMin,
            benMax: f.benMax,
            from: f.from,
            to: f.to,
            sort: f.sort,
            view: f.view,
            selected: {sector: f.sector, block: f.block, panchayat: f.panchayat, dept: f.dept, status: f.status, readiness: f.readiness, org: f.org},
          }}
          sorts={PUBLIC_SORTS}
          total={res.total}
          totalAll={res.totalAll}
        />
        <HStack gap={4} wrap="wrap">
          <Text type="supporting">
            Matching projects: estimated cost <Text weight="semibold">{formatINRCompact(res.totals.estimated)}</Text> · target beneficiaries{' '}
            <Text weight="semibold">{formatNumber(res.totals.beneficiaries)}</Text>
          </Text>
          <Link href={`/impact?${new URLSearchParams({...(f.block.length ? {block: f.block.join(',')} : {}), ...(f.sector.length ? {sector: f.sector.join(',')} : {})}).toString()}`}>See analytics for this selection →</Link>
        </HStack>

        {res.total === 0 ? (
          <Card>
            <EmptyState title="No projects match these filters" description="Remove a filter or widen the cost and beneficiary ranges." actions={<Button label="Clear all filters" href="/projects" />} />
          </Card>
        ) : f.view === 'map' ? (
          <DistrictMap
            points={toMapPoints(res.allMatching)}
            blocks={blocks.map((b) => ({name: b.name, nameHi: b.nameHi, lat: b.lat, lng: b.lng, count: res.allMatching.filter((p) => p.blockName === b.name).length}))}
          />
        ) : f.view === 'list' ? (
          <Card padding={0}>
            <Table density="balanced" hasHover>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Project</TableHeaderCell>
                  <TableHeaderCell>Sector</TableHeaderCell>
                  <TableHeaderCell>Location</TableHeaderCell>
                  <TableHeaderCell>Stage</TableHeaderCell>
                  <TableHeaderCell>Readiness</TableHeaderCell>
                  <TableHeaderCell>Est. cost</TableHeaderCell>
                  <TableHeaderCell>Beneficiaries</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {res.items.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <VStack gap={0.5}>
                        <Link href={`/projects/${p.slug}`}>{p.title}</Link>
                        <HStack gap={1} vAlign="center" wrap="wrap">
                          <Text type="supporting" size="xsm">
                            {p.referenceNumber} · {p.departmentName}
                          </Text>
                          <DemoTag isDemo={p.isDemo} compact />
                        </HStack>
                      </VStack>
                    </TableCell>
                    <TableCell>
                      <SectorBadge sector={p.sector} />
                    </TableCell>
                    <TableCell>
                      <VStack gap={0}>
                        <Link href={`/projects?block=${encodeURIComponent(p.blockName)}`}>{p.blockName}</Link>
                        {p.panchayat ? (
                          <Link href={`/projects?block=${encodeURIComponent(p.blockName)}&panchayat=${encodeURIComponent(p.panchayat)}`} type="supporting">
                            {p.panchayat}
                          </Link>
                        ) : null}
                      </VStack>
                    </TableCell>
                    <TableCell>
                      <ProjectStatusBadge status={p.status} />
                    </TableCell>
                    <TableCell>{READINESS_LABEL[p.readinessStatus] ?? p.readinessStatus}</TableCell>
                    <TableCell>
                      <Text hasTabularNumbers>{formatINRCompact(p.estimatedBudget)}</Text>
                    </TableCell>
                    <TableCell>
                      <Text hasTabularNumbers>{formatNumber(p.targetBeneficiaries)}</Text>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        ) : (
          <Grid columns={{minWidth: 300, repeat: 'fill'}} gap={4}>
            {res.items.map((p) => (
              <ProjectCard key={p.id} p={p} />
            ))}
          </Grid>
        )}
        {f.view !== 'map' ? <UrlPagination page={res.page} totalPages={res.totalPages} totalItems={res.total} pageSize={PAGE_SIZE} /> : null}
      </Band>
    </VStack>
  );
}
