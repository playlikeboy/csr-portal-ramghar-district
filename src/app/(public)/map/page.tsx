import type {Metadata} from 'next';
import Link from 'next/link';
import {parsePublicFilters, searchPublicProjects, getBlocks, filtersToParams} from '@/server/services/public';
import {formatINRCompact, formatNumber} from '@/lib/format';
import {Band} from '@/components/public/blocks';
import {PageHeader, PortalPanel} from '@/components/ui/common';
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
    <Band>
      <JsonLd data={breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: c.crumb}])} />
      <PageHeader
        title={c.title}
        description={c.description}
        breadcrumbs={[{label: t.common.home, href: '/'}, {label: c.crumb}]}
        actions={<ShareButton label={t.explore.share.shareView} />}
      />
      <ProjectFilters facets={facets} state={filterState(f, 'map')} sorts={localizedSorts(t)} total={res.total} totalAll={res.totalAll} showView={false} />
      <PortalPanel title={c.title} subtitle={`${res.allMatching.length} / ${res.totalAll}`}>
        <DistrictMap
          points={localizePoints(toMapPoints(withMapMeta(res.allMatching, t)), t)}
          blocks={perBlock.map((b) => ({name: b.name, nameHi: b.nameHi, lat: b.lat, lng: b.lng, count: b.count}))}
          height={560}
        />
      </PortalPanel>
      <PortalPanel tinted title="Ramgarh Blocks Overview (6 Blocks)">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
          {perBlock.map((b) => (
            <Link
              key={b.id}
              href={`/projects?${blockQs(b.name)}`}
              aria-label={fmt(c.cardLabel, {name: b.name, n: b.count})}
              className="flex flex-col gap-1 border border-border-button-default border-t-2 border-t-portal-panel-header bg-background-primary-default p-4 transition-colors hover:border-portal-active hover:bg-background-secondary-default"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-body-medium font-semibold text-text-primary">{b.name}</span>
                <span className="text-caption-1-regular text-text-tertiary">{b.nameHi}</span>
              </div>
              <span className="font-mono text-title-1-semibold text-portal-kpi-accent tabular-nums">{b.count}</span>
              <span className="text-caption-1-regular text-text-secondary">{fmt(c.cardMoney, {cost: formatINRCompact(b.cost), people: formatNumber(b.ben)})}</span>
              {b.count > 0 ? <span className="text-caption-1-regular text-text-tertiary">{fmt(c.cardStatus, {seeking: b.seeking, delayed: b.delayed})}</span> : null}
            </Link>
          ))}
        </div>
      </PortalPanel>
    </Band>
  );
}
