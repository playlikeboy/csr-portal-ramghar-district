import type {Metadata} from 'next';
import {Grid} from '@astryxdesign/core/Grid';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {Link} from '@astryxdesign/core/Link';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {parsePublicFilters, searchPublicProjects, PAGE_SIZE, getBlocks, filtersToParams, FUNDING_STATUS, SCHEDULE_STATUS} from '@/server/services/public';
import {READINESS_LABEL, formatDate, formatINRCompact, formatNumber} from '@/lib/format';
import {Band, ProjectCard, SectorBadge} from '@/components/public/blocks';
import {ProjectFilters} from '@/components/public/project-filters';
import {facetDefs, filterState, withMapMeta, localizePoints, localizedSorts, MORE_FACETS} from './facets';
import {UrlPagination} from '@/components/public/url-pagination';
import {fmt, getT} from '@/lib/i18n/server';
import {ProjectStatusBadge, DemoTag, PageHeader} from '@/components/ui/common';
import {DistrictMap} from '@/components/map/district-map';
import {toMapPoints} from '@/components/map/map-points';
import {publicPageMetadata} from '@/lib/seo-server';
import {JsonLd} from '@/components/seo/json-ld';
import {getPublicDataUpdatedAt} from '@/server/services/seo';
import {breadcrumbJsonLd, projectListJsonLd} from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('projects', '/projects');
}
export const dynamic = 'force-dynamic';

export default async function ProjectsPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const sp = await searchParams;
  const f = parsePublicFilters(sp);
  const [res, blocks, t, updatedAt] = await Promise.all([searchPublicProjects(f), f.view === 'map' ? getBlocks() : Promise.resolve([]), getT(), getPublicDataUpdatedAt().catch(() => null)]);
  const c = t.explore.projects;

  const facets = facetDefs(t, res.facets, ['sector', 'block', 'panchayat', 'village', 'status', 'funding'], MORE_FACETS.filter((k) => k !== 'funding'));

  return (
    <VStack gap={0}>
      <Band padding={6}>
        <JsonLd data={[breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: c.crumb}]), projectListJsonLd(t.seo.projectListName, res.items)]} />
        <PageHeader
          title={c.title}
          description={c.description}
          breadcrumbs={[{label: t.common.home, href: '/'}, {label: c.crumb}]}
          actions={<Button label={c.download} href={`/api/reports/public?report=portfolio&format=csv&${new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (v === undefined || k === 'page' || k === 'view' ? [] : [[k === 'dept' ? 'department' : k, Array.isArray(v) ? v.join(',') : v]]))).toString()}`} />}
        />
        <ProjectFilters
          facets={facets}
          state={filterState(f)}
          sorts={localizedSorts(t)}
          total={res.total}
          totalAll={res.totalAll}
        />
        <HStack gap={4} wrap="wrap">
          <Text type="supporting">
            {c.totalsCost} <Text weight="semibold">{formatINRCompact(res.totals.estimated)}</Text> {c.totalsPeople}{' '}
            <Text weight="semibold">{formatNumber(res.totals.beneficiaries)}</Text>
          </Text>
          <Link href={`/impact?${filtersToParams(f, ['page', 'view', 'sort']).toString()}`}>{c.analytics}</Link>
          {updatedAt ? (
            <Text type="supporting" size="sm">
              {fmt(t.seo.dataUpdated, {date: formatDate(updatedAt)})}
            </Text>
          ) : null}
        </HStack>

        {res.total === 0 ? (
          <Card>
            <EmptyState title={c.emptyTitle} description={c.emptyText} actions={<Button label={c.clear} href="/projects" />} />
          </Card>
        ) : f.view === 'map' ? (
          <DistrictMap
            points={localizePoints(toMapPoints(withMapMeta(res.allMatching, t)), t)}
            blocks={blocks.map((b) => ({name: b.name, nameHi: b.nameHi, lat: b.lat, lng: b.lng, count: res.allMatching.filter((p) => p.blockName === b.name).length}))}
          />
        ) : f.view === 'list' ? (
          <Card padding={0}>
            <Table density="balanced" hasHover>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>{c.colProject}</TableHeaderCell>
                  <TableHeaderCell>{c.colSector}</TableHeaderCell>
                  <TableHeaderCell>{c.colLocation}</TableHeaderCell>
                  <TableHeaderCell>{c.colStage}</TableHeaderCell>
                  <TableHeaderCell>{c.colFunding}</TableHeaderCell>
                  <TableHeaderCell>{c.colWork}</TableHeaderCell>
                  <TableHeaderCell>{c.colCost}</TableHeaderCell>
                  <TableHeaderCell>{c.colPeople}</TableHeaderCell>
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
                      <SectorBadge sector={p.sector} t={t} />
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
                      <ProjectStatusBadge status={p.status} label={t.tax.status[p.status]} />
                    </TableCell>
                    <TableCell>
                      <VStack gap={0}>
                        <Text size="sm">{p.funding.map((x) => t.tax.funding[x] ?? FUNDING_STATUS[x].label).join(' · ')}</Text>
                        <Text type="supporting" size="xsm">
                          {(t.tax.readiness as Record<string, string>)[p.readinessStatus] ?? READINESS_LABEL[p.readinessStatus] ?? p.readinessStatus}
                        </Text>
                      </VStack>
                    </TableCell>
                    <TableCell>
                      <VStack gap={0}>
                        <Text size="sm" hasTabularNumbers>
                          {p.progressPct === null ? '—' : `${p.progressPct}%`}
                        </Text>
                        <Text type="supporting" size="xsm">
                          {t.tax.schedule[p.schedule] ?? SCHEDULE_STATUS[p.schedule].label}
                        </Text>
                      </VStack>
                    </TableCell>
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
              <ProjectCard key={p.id} p={p} t={t} />
            ))}
          </Grid>
        )}
        {f.view !== 'map' ? <UrlPagination page={res.page} totalPages={res.totalPages} totalItems={res.total} pageSize={PAGE_SIZE} /> : null}
      </Band>
    </VStack>
  );
}
