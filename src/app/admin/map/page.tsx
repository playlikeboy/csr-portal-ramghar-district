import type {Metadata} from 'next';
import Link from 'next/link';
import {eq} from 'drizzle-orm';
import {FilterChips} from '@/components/admin/filter-chips';
import {ProjectFilterBar} from '@/components/admin/project-filter-bar';
import {DistrictMap} from '@/components/map/district-map';
import {toMapPoints} from '@/components/map/map-points';
import {AlertBanner, PageHeader, SurfaceCard} from '@/components/ui/common';
import {READINESS_LABEL, SECTOR_META, formatINRCompact} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {activeFilterChips, filtersToQuery, listAllProjects, listProjects, parseProjectFilters, PROJECT_SORTS} from '@/server/services/project-queries';
import {STATUS_META} from '@/server/workflow';

export const metadata: Metadata = {title: 'District map'};

const statusLabels = Object.fromEntries(Object.entries(STATUS_META).map(([k, v]) => [k, v.label]));
const sectorLabels = Object.fromEntries(Object.entries(SECTOR_META).map(([k, v]) => [k, v.label]));

export default async function AdminMapPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requirePageActor({workspace: 'admin', permission: 'project.view_internal'});
  const f = parseProjectFilters(await searchParams);
  const [rows, facetResult, blocks] = await Promise.all([
    listAllProjects(actor, f),
    listProjects(actor, {...f, page: 1, pageSize: 1}),
    getDb()
      .select({
        id: schema.administrativeUnit.id,
        name: schema.administrativeUnit.name,
        nameHi: schema.administrativeUnit.nameHi,
        lat: schema.administrativeUnit.centroidLat,
        lng: schema.administrativeUnit.centroidLng,
      })
      .from(schema.administrativeUnit)
      .where(eq(schema.administrativeUnit.unitType, 'BLOCK')),
  ]);
  const blockById = new Map(blocks.map((b) => [b.id, b]));
  const points = toMapPoints(
    rows.map((r) => {
      const b = blockById.get(r.blockId);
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
  const chips = activeFilterChips(f, '/admin/map', {
    department: deptLabels,
    sector: sectorLabels,
    status: statusLabels,
    readiness: READINESS_LABEL,
  });

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-4">
      <PageHeader
        title="District map"
        description="Every project in the current filter, coloured by sector. Click a marker to open the work item."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Map'}]}
      />
      <SurfaceCard className="min-w-0">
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
      </SurfaceCard>
      <FilterChips chips={chips} clearHref="/admin/map" />
      {approxCount > 0 ? (
        <AlertBanner
          tone="info"
          title={`${approxCount} of ${points.length} projects are shown at their block centre`}
          description="Sensitive sites (for example schools and health facilities) and projects without verified coordinates are never pinned exactly. Block centroids are approximate until verified GIS data is loaded."
        />
      ) : null}
      <div className="w-full min-w-0 overflow-hidden [&_.h-\[480px\]]:!h-[min(58vh,20rem)] sm:[&_.h-\[480px\]]:!h-[min(62vh,26rem)] lg:[&_.h-\[480px\]]:!h-[520px] [&_[aria-label='Map of Ramgarh district projects']]:!h-[min(58vh,20rem)] sm:[&_[aria-label='Map of Ramgarh district projects']]:!h-[min(62vh,26rem)] lg:[&_[aria-label='Map of Ramgarh district projects']]:!h-[520px]">
        <DistrictMap
          points={points}
          blocks={blocks.map((b) => ({
            name: b.name,
            nameHi: b.nameHi,
            lat: b.lat,
            lng: b.lng,
            count: rows.filter((r) => r.blockId === b.id).length,
          }))}
          height={520}
        />
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
        {blocks.map((b) => (
          <Link
            key={b.id}
            href={`/admin/map?block=${encodeURIComponent(b.name)}`}
            className="flex min-w-0 flex-col gap-1 border border-border-button-default border-t-2 border-t-portal-panel-header bg-background-primary-default p-4 transition-colors hover:border-portal-active hover:bg-background-secondary-default"
          >
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
              <span className="break-words text-body-medium font-semibold text-text-primary">{b.name}</span>
              {b.nameHi ? <span className="text-caption-1-regular text-text-tertiary">{b.nameHi}</span> : null}
            </div>
            <span className="font-mono text-title-1-semibold text-portal-kpi-accent tabular-nums">{rows.filter((r) => r.blockId === b.id).length}</span>
            <span className="text-caption-1-regular text-text-secondary">Projects in current filter</span>
          </Link>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-body-2-regular text-text-secondary">
        <span>{points.length} projects on the map.</span>
        <Link href={`/admin/projects${filtersToQuery(f, {})}`} className="text-body-2-medium text-text-brand hover:underline">
          Open the same selection as a table →
        </Link>
      </div>
    </div>
  );
}
