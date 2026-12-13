/** Shared facet setup for the public project directory, map and impact pages. Server-only (labels come from server metadata). */
import type {FacetDef, FilterState} from '@/components/public/project-filters';
import type {PublicFilters, PublicProjectRow, searchPublicProjects} from '@/server/services/public';
import {FUNDING_STATUS, SCHEDULE_STATUS} from '@/server/services/public';
import type {MapPoint} from '@/components/map/district-map';
import type {Dict} from '@/lib/i18n/dictionaries';
import {fmt} from '@/lib/i18n/config';

type Facets = Awaited<ReturnType<typeof searchPublicProjects>>['facets'];
export type FacetKey = keyof Facets;

/** Builds facet definitions in the given order. Keys in `more` go under "More filters". */
export function facetDefs(t: Dict, facets: Facets, main: FacetKey[], more: FacetKey[] = []): FacetDef[] {
  // Option labels come from server metadata in English; swap in the dictionary text where one exists.
  const tx = t.tax;
  const maps: Partial<Record<FacetKey, Record<string, string>>> = {
    status: tx.status,
    readiness: tx.readiness,
    funding: tx.funding,
    schedule: tx.schedule,
    budgetBand: tx.budgetBands,
    benBand: tx.benBands,
    progress: tx.progressBands,
  };
  const def = (key: FacetKey, isMore: boolean): FacetDef => {
    let options = facets[key];
    const map = maps[key];
    if (key === 'sector') options = options.map((o) => ({...o, label: tx.sectors[o.value as keyof typeof tx.sectors]?.label ?? o.label}));
    else if (key === 'fy') options = options.map((o) => ({...o, label: fmt(tx.fyPrefix, {year: o.value})}));
    else if (map) options = options.map((o) => ({...o, label: map[o.value] ?? o.label}));
    return {key, label: tx.facets[key], options, isMore, hideEmpty: key === 'village' || key === 'panchayat'};
  };
  return [...main.map((k) => def(k, false)), ...more.map((k) => def(k, true))];
}

/** Current selection for every facet key (the filter component ignores keys it has no facet for). */
export function selectedOf(f: PublicFilters): FilterState['selected'] {
  return {
    sector: f.sector,
    block: f.block,
    panchayat: f.panchayat,
    village: f.village,
    dept: f.dept,
    status: f.status,
    readiness: f.readiness,
    org: f.org,
    agency: f.agency,
    fy: f.fy,
    startYear: f.startYear,
    funding: f.funding,
    budgetBand: f.budgetBand,
    benBand: f.benBand,
    progress: f.progress,
    schedule: f.schedule,
  };
}

export function filterState(f: PublicFilters, view?: string): FilterState {
  return {
    q: f.q,
    budgetMin: f.budgetMin,
    budgetMax: f.budgetMax,
    benMin: f.benMin,
    benMax: f.benMax,
    from: f.from,
    to: f.to,
    sort: f.sort,
    view: view ?? f.view,
    selected: selectedOf(f),
  };
}

/** The deeper filters, in the order shown under "More filters". */
export const MORE_FACETS: FacetKey[] = ['funding', 'fy', 'startYear', 'schedule', 'progress', 'budgetBand', 'benBand', 'dept', 'agency', 'org', 'readiness'];

/** Adds a short funding / progress line to each map popup. */
export function withMapMeta<T extends PublicProjectRow>(rows: T[], t: Dict): Array<T & {meta: string}> {
  return rows.map((p) => ({
    ...p,
    meta: [
      p.isDemo ? t.explore.projects.demoLabel : null,
      p.funding.map((x) => t.tax.funding[x] ?? FUNDING_STATUS[x].label).join(', '),
      p.progressPct === null ? null : fmt(t.tax.workDonePct, {pct: p.progressPct}),
      t.tax.schedule[p.schedule] ?? SCHEDULE_STATUS[p.schedule].label,
    ]
      .filter(Boolean)
      .join(' · '),
  }));
}

/** Translates the sector and stage text shown in map popups (toMapPoints fills English). */
export function localizePoints(points: MapPoint[], t: Dict): MapPoint[] {
  return points.map((pt) => ({
    ...pt,
    sectorLabel: t.tax.sectors[pt.sector]?.label ?? pt.sectorLabel,
    statusLabel: t.tax.status[pt.status] ?? pt.statusLabel,
  }));
}

/** Sort options in the visitor's language. */
export function localizedSorts(t: Dict): Record<string, string> {
  return t.tax.sorts;
}
