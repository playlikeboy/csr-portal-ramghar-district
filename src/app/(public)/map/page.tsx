import type {Metadata} from 'next';
import Link from 'next/link';
import {parsePublicFilters, searchPublicProjects, getBlocks, filtersToParams} from '@/server/services/public';
import {formatINRCompact, formatNumber} from '@/lib/format';
import {Band} from '@/components/public/blocks';
import {NothingYet} from '@/components/public/nothing-yet';
import {Illustration, PageDecor} from '@/components/illustrations';
import {PageHeader, PortalPanel} from '@/components/ui/common';
import {ProjectFilters} from '@/components/public/project-filters';
import {facetDefs, filterState, withMapMeta, localizePoints, localizedSorts, MORE_FACETS} from '../projects/facets';
import {DistrictMap} from '@/components/map/district-map';
import {toMapPoints} from '@/components/map/map-points';
import {ShareButton} from '@/components/public/share-button';
import {BlockCoverageInfographic} from '@/components/public/infographics';
import {fmt, getLocale, getT} from '@/lib/i18n/server';
import {publicPageMetadata} from '@/lib/seo-server';
import {JsonLd} from '@/components/seo/json-ld';
import {breadcrumbJsonLd} from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('map', '/map');
}
export const revalidate = 300;

export default async function MapPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const f = parsePublicFilters(await searchParams);
  const [res, blocks, t, locale] = await Promise.all([searchPublicProjects({...f, view: 'map'}), getBlocks(), getT(), getLocale()]);
  const c = t.explore.map;
  const hasProjects = res.totalAll > 0;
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
      <div className="relative overflow-hidden">
        <PageDecor corners={false} className="opacity-80" />
        <div className="relative">
          <PageHeader
            title={c.title}
            description={c.description}
            breadcrumbs={[{label: t.common.home, href: '/'}, {label: c.crumb}]}
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1.5" aria-hidden="true">
                  <Illustration src="/illustrations/scenes/map-district.svg" alt="" aria-hidden width={72} height={48} className="h-10 w-auto object-contain" />
                  <Illustration src="/illustrations/nature/trees.svg" alt="" aria-hidden width={40} height={40} className="h-10 w-10 object-contain" />
                  <Illustration src="/illustrations/nature/houses.svg" alt="" aria-hidden width={40} height={40} className="h-10 w-10 object-contain" />
                </span>
                <ShareButton label={t.explore.share.shareView} />
              </div>
            }
          />
        </div>
      </div>
      {hasProjects ? (
        <>
          <ProjectFilters facets={facets} state={filterState(f, 'map')} sorts={localizedSorts(t)} total={res.total} totalAll={res.totalAll} showView={false} />
          <BlockCoverageInfographic
            locale={locale}
            blocks={perBlock.map((b) => ({
              name: locale === 'hi' && b.nameHi ? b.nameHi : b.name,
              count: b.count,
            }))}
          />
        </>
      ) : null}
      <PortalPanel title={c.title} subtitle={hasProjects ? `${res.allMatching.length} / ${res.totalAll}` : undefined}>
        <DistrictMap
          key={f.block.join('|')}
          points={localizePoints(toMapPoints(withMapMeta(res.allMatching, t)), t)}
          blocks={perBlock.map((b) => ({name: b.name, nameHi: b.nameHi, lat: b.lat, lng: b.lng, count: b.count}))}
          height={560}
          initialBlock={f.block.length === 1 ? f.block[0] : undefined}
        />
      </PortalPanel>
      {hasProjects ? (
        <PortalPanel
          tinted
          title={locale === 'hi' ? `रामगढ़ प्रखंड अवलोकन (${perBlock.length} प्रखंड)` : `Ramgarh Blocks Overview (${perBlock.length} Blocks)`}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
            {perBlock.map((b) => (
              <Link
                key={b.id}
                href={`/projects?${blockQs(b.name)}`}
                aria-label={fmt(c.cardLabel, {name: b.name, n: b.count})}
                className="flex min-w-0 flex-col gap-1 border border-border-button-default border-t-2 border-t-portal-panel-header bg-background-primary-default p-4 transition-colors hover:border-portal-active hover:bg-background-secondary-default"
              >
                <div className="flex min-w-0 items-center justify-between gap-2">
                  <span className="min-w-0 break-words text-body-medium font-semibold text-text-primary">{b.name}</span>
                  <span className="shrink-0 text-caption-1-regular text-text-tertiary">{b.nameHi}</span>
                </div>
                <span className="font-mono text-title-1-semibold text-portal-kpi-accent tabular-nums">{b.count}</span>
                <span className="break-words text-caption-1-regular text-text-secondary">{fmt(c.cardMoney, {cost: formatINRCompact(b.cost), people: formatNumber(b.ben)})}</span>
                {b.count > 0 ? <span className="text-caption-1-regular text-text-tertiary">{fmt(c.cardStatus, {seeking: b.seeking, delayed: b.delayed})}</span> : null}
              </Link>
            ))}
          </div>
        </PortalPanel>
      ) : (
        <NothingYet kind="projects" t={t} currentPath="/map" />
      )}
    </Band>
  );
}
