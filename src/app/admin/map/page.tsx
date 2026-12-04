import type {Metadata} from 'next';
import {eq} from 'drizzle-orm';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Text} from '@astryxdesign/core/Text';
import {Banner} from '@astryxdesign/core/Banner';
import {Link} from '@astryxdesign/core/Link';
import {requirePageActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {activeFilterChips, filtersToQuery, listAllProjects, listProjects, parseProjectFilters, PROJECT_SORTS} from '@/server/services/project-queries';
import {STATUS_META} from '@/server/workflow';
import {formatINRCompact, READINESS_LABEL, SECTOR_META} from '@/lib/format';
import {PageHeader} from '@/components/ui/common';
import {DistrictMap} from '@/components/map/district-map';
import {toMapPoints} from '@/components/map/map-points';
import {ProjectFilterBar} from '@/components/admin/project-filter-bar';
import {FilterChips} from '@/components/admin/filter-chips';

export const metadata: Metadata = {title: 'District map'};

const statusLabels = Object.fromEntries(Object.entries(STATUS_META).map(([k, v]) => [k, v.label]));
const sectorLabels = Object.fromEntries(Object.entries(SECTOR_META).map(([k, v]) => [k, v.label]));

export default async function AdminMapPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const actor = await requirePageActor({workspace: 'admin', permission: 'project.view_internal'});
  const f = parseProjectFilters(await searchParams);
  const [rows, facetResult, blocks] = await Promise.all([
    listAllProjects(actor, f),
    listProjects(actor, {...f, page: 1, pageSize: 1}),
    getDb()
      .select({id: schema.administrativeUnit.id, name: schema.administrativeUnit.name, nameHi: schema.administrativeUnit.nameHi, lat: schema.administrativeUnit.centroidLat, lng: schema.administrativeUnit.centroidLng})
      .from(schema.administrativeUnit)
      .where(eq(schema.administrativeUnit.unitType, 'BLOCK')),
  ]);
  const blockById = new Map(blocks.map((b) => [b.id, b]));
  const points = toMapPoints(
    rows.map((r) => {
      const b = blockById.get(r.blockId);
      // Sensitive sites and projects without coordinates are shown at the block centroid only.
      const approx = r.isLocationSensitive || r.latitude === null || r.longitude === null;
      return {
        id: r.id,
        title: r.title,
        lat: approx ? (b?.lat ?? null) : r.latitude,
        lng: approx ? (b?.lng ?? null) : r.longitude,
        sector: r.sector,
        status: r.status,
        blockName: r.blockName,
        isApproxLocation: approx,
        href: `/admin/projects/${r.id}`,
        meta: `${r.referenceNumber} · ${formatINRCompact(r.estimatedBudget)}`,
      };
    }),
  );
  const approxCount = points.filter((p) => p.approx).length;
  const deptLabels = Object.fromEntries(facetResult.facets.department.map((d) => [d.value, d.label]));
  const chips = activeFilterChips(f, '/admin/map', {department: deptLabels, sector: sectorLabels, status: statusLabels, readiness: READINESS_LABEL});

  return (
    <VStack gap={4} padding={6}>
      <PageHeader
        title="District map"
        description="Every project in the current filter, coloured by sector. Click a marker to open the work item."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Map'}]}
      />
      <Card>
        <ProjectFilterBar
          sorts={PROJECT_SORTS}
          hide={['dates']}
          facets={{
            sector: facetResult.facets.sector.map((o) => ({...o, label: sectorLabels[o.value] ?? o.label})),
            block: facetResult.facets.block,
            panchayat: facetResult.facets.panchayat,
            department: facetResult.facets.department,
            status: facetResult.facets.status.map((o) => ({...o, label: statusLabels[o.value] ?? o.label})),
            readiness: facetResult.facets.readiness.map((o) => ({...o, label: READINESS_LABEL[o.value] ?? o.label})),
          }}
        />
      </Card>
      <FilterChips chips={chips} clearHref="/admin/map" />
      {approxCount > 0 ? (
        <Banner
          status="info"
          title={`${approxCount} of ${points.length} projects are shown at their block centre`}
          description="Sensitive sites (for example schools and health facilities) and projects without verified coordinates are never pinned exactly. Block centroids are approximate until verified GIS data is loaded."
        />
      ) : null}
      <DistrictMap points={points} blocks={blocks.map((b) => ({name: b.name, nameHi: b.nameHi, lat: b.lat, lng: b.lng, count: rows.filter((r) => r.blockId === b.id).length}))} />
      <HStack gap={2}>
        <Text type="supporting" size="sm">
          {points.length} projects on the map.
        </Text>
        <Link href={`/admin/projects${filtersToQuery(f, {})}`}>Open the same selection as a table →</Link>
      </HStack>
    </VStack>
  );
}
