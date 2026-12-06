import type {Metadata} from 'next';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Text} from '@astryxdesign/core/Text';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Banner} from '@astryxdesign/core/Banner';
import {parsePublicFilters, searchPublicProjects, getBlocks, filtersToParams} from '@/server/services/public';
import {formatINRCompact, formatNumber} from '@/lib/format';
import {Band} from '@/components/public/blocks';
import {PageHeader} from '@/components/ui/common';
import {ProjectFilters} from '@/components/public/project-filters';
import {facetDefs, filterState, withMapMeta, localizePoints, localizedSorts, MORE_FACETS} from '../projects/facets';
import {DistrictMap} from '@/components/map/district-map';
import {toMapPoints} from '@/components/map/map-points';
import {ShareButton} from '@/components/public/share-button';
import {fmt, getT} from '@/lib/i18n/server';
import {publicPageMetadata} from '@/lib/seo-server';
import {JsonLd} from '@/components/seo/json-ld';
import {breadcrumbJsonLd} from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('map', '/map');
}
export const dynamic = 'force-dynamic';

export default async function MapPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const f = parsePublicFilters(await searchParams);
  const [res, blocks, t] = await Promise.all([searchPublicProjects({...f, view: 'map'}), getBlocks(), getT()]);
  const c = t.explore.map;
  const facets = facetDefs(t, res.facets, ['sector', 'block', 'panchayat', 'village', 'status', 'funding'], MORE_FACETS.filter((k) => k !== 'funding'));
  const perBlock = blocks.map((b) => {
    const inB = res.allMatching.filter((p) => p.blockName === b.name);
    return {
      ...b,
      count: inB.length,
      cost: inB.reduce((s, p) => s + p.estimatedBudget, 0),
      ben: inB.reduce((s, p) => s + (p.targetBeneficiaries ?? 0), 0),
      seeking: inB.filter((p) => p.funding.includes('SEEKING')).length,
      delayed: inB.filter((p) => p.schedule === 'DELAYED').length,
    };
  });

  const blockQs = (name: string) => {
    const p = filtersToParams(f, ['block', 'panchayat', 'village', 'page', 'view']);
    p.set('block', name);
    return p.toString();
  };

  return (
    <Band padding={6}>
      <JsonLd data={breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: c.crumb}])} />
      <PageHeader
        title={c.title}
        description={c.description}
        breadcrumbs={[{label: t.common.home, href: '/'}, {label: c.crumb}]}
        actions={<ShareButton label={t.explore.share.shareView} />}
      />
      <Banner
        status="info"
        title={c.bannerTitle}
        description={c.bannerText}
      />
      <ProjectFilters facets={facets} state={filterState(f, 'map')} sorts={localizedSorts(t)} total={res.total} totalAll={res.totalAll} showView={false} />
      <DistrictMap points={localizePoints(toMapPoints(withMapMeta(res.allMatching, t)), t)} blocks={perBlock.map((b) => ({name: b.name, nameHi: b.nameHi, lat: b.lat, lng: b.lng, count: b.count}))} height={560} />
      <Grid columns={{minWidth: 180, repeat: 'fill'}} gap={3}>
        {perBlock.map((b) => (
          <ClickableCard key={b.id} href={`/projects?${blockQs(b.name)}`} label={fmt(c.cardLabel, {name: b.name, n: b.count})} padding={4}>
            <VStack gap={1}>
              <HStack hAlign="between">
                <Text weight="semibold">{b.name}</Text>
                <Text type="supporting">{b.nameHi}</Text>
              </HStack>
              <Text size="2xl" weight="bold" hasTabularNumbers>
                {b.count}
              </Text>
              <Text type="supporting" size="xsm">
                {fmt(c.cardMoney, {cost: formatINRCompact(b.cost), people: formatNumber(b.ben)})}
              </Text>
              {b.count > 0 ? (
                <Text type="supporting" size="xsm">
                  {fmt(c.cardStatus, {seeking: b.seeking, delayed: b.delayed})}
                </Text>
              ) : null}
            </VStack>
          </ClickableCard>
        ))}
      </Grid>
    </Band>
  );
}
