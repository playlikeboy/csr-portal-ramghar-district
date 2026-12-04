import type {Metadata} from 'next';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Text} from '@astryxdesign/core/Text';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Banner} from '@astryxdesign/core/Banner';
import {parsePublicFilters, searchPublicProjects, getBlocks, PUBLIC_SORTS} from '@/server/services/public';
import {SECTOR_META, READINESS_LABEL, formatINRCompact, formatNumber} from '@/lib/format';
import {STATUS_META} from '@/server/workflow';
import {Band} from '@/components/public/blocks';
import {PageHeader} from '@/components/ui/common';
import {ProjectFilters, type FacetDef} from '@/components/public/project-filters';
import {DistrictMap} from '@/components/map/district-map';
import {toMapPoints} from '@/components/map/map-points';
import {ShareButton} from '@/components/public/share-button';

export const metadata: Metadata = {title: 'District map'};
export const dynamic = 'force-dynamic';

export default async function MapPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const f = parsePublicFilters(await searchParams);
  const [res, blocks] = await Promise.all([searchPublicProjects({...f, view: 'map'}), getBlocks()]);
  const facets: FacetDef[] = [
    {key: 'sector', label: 'Sector', options: res.facets.sector.map((o) => ({...o, label: SECTOR_META[o.value as keyof typeof SECTOR_META].label}))},
    {key: 'block', label: 'Block', options: res.facets.block},
    {key: 'status', label: 'Stage', options: res.facets.status.map((o) => ({...o, label: STATUS_META[o.value as keyof typeof STATUS_META].label}))},
    {key: 'readiness', label: 'Readiness', options: res.facets.readiness.map((o) => ({...o, label: READINESS_LABEL[o.value] ?? o.value}))},
    {key: 'dept', label: 'Department', options: res.facets.dept},
  ];
  const perBlock = blocks.map((b) => {
    const inB = res.allMatching.filter((p) => p.blockName === b.name);
    return {...b, count: inB.length, cost: inB.reduce((s, p) => s + p.estimatedBudget, 0), ben: inB.reduce((s, p) => s + (p.targetBeneficiaries ?? 0), 0)};
  });

  return (
    <Band padding={6}>
      <PageHeader
        title="District project map"
        description="Explore where projects are across Ramgarh. Filter by sector, stage or block; click a marker for details. Select a block below to drill into its projects."
        breadcrumbs={[{label: 'Home', href: '/'}, {label: 'Map'}]}
        actions={<ShareButton label="Share this view" />}
      />
      <Banner
        status="info"
        title="Illustrative, unverified coordinates"
        description="Marker positions and block areas are approximate for demonstration. Production use requires verified district GIS boundaries and project coordinates. Sensitive sites are shown only at block level."
      />
      <ProjectFilters facets={facets} state={{q: f.q, sort: f.sort, view: 'map', selected: {sector: f.sector, block: f.block, status: f.status, readiness: f.readiness, dept: f.dept}}} sorts={PUBLIC_SORTS} total={res.total} totalAll={res.totalAll} showView={false} />
      <DistrictMap points={toMapPoints(res.allMatching)} blocks={perBlock.map((b) => ({name: b.name, nameHi: b.nameHi, lat: b.lat, lng: b.lng, count: b.count}))} height={560} />
      <Grid columns={{minWidth: 180, repeat: 'fill'}} gap={3}>
        {perBlock.map((b) => (
          <ClickableCard key={b.id} href={`/projects?block=${encodeURIComponent(b.name)}${f.sector.length ? `&sector=${f.sector.join(',')}` : ''}`} label={`${b.name}: ${b.count} projects`} padding={4}>
            <VStack gap={1}>
              <HStack hAlign="between">
                <Text weight="semibold">{b.name}</Text>
                <Text type="supporting">{b.nameHi}</Text>
              </HStack>
              <Text size="2xl" weight="bold" hasTabularNumbers>
                {b.count}
              </Text>
              <Text type="supporting" size="xsm">
                {formatINRCompact(b.cost)} est. · {formatNumber(b.ben)} target beneficiaries
              </Text>
            </VStack>
          </ClickableCard>
        ))}
      </Grid>
    </Band>
  );
}
