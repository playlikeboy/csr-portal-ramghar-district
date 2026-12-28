import type {PublicProjectRow} from '@/server/services/public';

/** Fields of one project in the open data files. Everything here is already shown on the project's public page. */
export interface OpenProject {
  reference: string;
  title: string;
  url: string;
  sector: string;
  status: string;
  department: string;
  block: string;
  panchayat: string | null;
  village: string | null;
  financialYear: string | null;
  estimatedCostInr: number;
  csrCommittedInr: number;
  csrSpentVerifiedInr: number;
  targetBeneficiaries: number | null;
  progressPercent: number | null;
  startDate: string | null;
  expectedCompletionDate: string | null;
  /** Point shown on the public map. When `isApproximate` is true it is the centre of the block, not the site. */
  location: {latitude: number; longitude: number; isApproximate: boolean} | null;
  isDemo: boolean;
}

export interface OpenDataset {
  title: string;
  publisher: string;
  generatedAt: string;
  count: number;
  projects: OpenProject[];
}

interface GeoFeature {
  type: 'Feature';
  id: string;
  geometry: {type: 'Point'; coordinates: [number, number]} | null;
  properties: Omit<OpenProject, 'location'> & {isApproximateLocation: boolean | null};
}

export interface GeoDataset {
  type: 'FeatureCollection';
  features: GeoFeature[];
}

const DATASET_TITLE = 'Public CSR projects, Ramgarh district, Jharkhand';
const PUBLISHER = 'District CSR Cell, Ramgarh';

/** Copies only the fields listed above, so a column added to the row later is never published by accident. */
export function toOpenProject(row: PublicProjectRow, toUrl: (path: string) => string): OpenProject {
  const hasPoint = row.lat != null && row.lng != null;
  return {
    reference: row.referenceNumber,
    title: row.title,
    url: toUrl(`/projects/${row.slug}`),
    sector: row.sector,
    status: row.status,
    department: row.departmentName,
    block: row.blockName,
    panchayat: row.panchayat,
    village: row.village,
    financialYear: row.fy,
    estimatedCostInr: row.estimatedBudget,
    csrCommittedInr: row.fin.commit,
    csrSpentVerifiedInr: row.fin.verified,
    targetBeneficiaries: row.targetBeneficiaries,
    progressPercent: row.progressPct,
    startDate: row.startDate,
    expectedCompletionDate: row.expectedCompletionDate,
    location: hasPoint ? {latitude: row.lat as number, longitude: row.lng as number, isApproximate: row.isApproxLocation} : null,
    isDemo: row.isDemo,
  };
}

export function toOpenDataset(rows: PublicProjectRow[], toUrl: (path: string) => string, now: Date): OpenDataset {
  return {title: DATASET_TITLE, publisher: PUBLISHER, generatedAt: now.toISOString(), count: rows.length, projects: rows.map((row) => toOpenProject(row, toUrl))};
}

export function toGeoDataset(rows: PublicProjectRow[], toUrl: (path: string) => string): GeoDataset {
  return {
    type: 'FeatureCollection',
    features: rows.map((row) => {
      const {location, ...properties} = toOpenProject(row, toUrl);
      return {
        type: 'Feature',
        id: row.referenceNumber,
        // GeoJSON puts longitude first.
        geometry: location ? {type: 'Point', coordinates: [location.longitude, location.latitude]} : null,
        properties: {...properties, isApproximateLocation: location?.isApproximate ?? null},
      };
    }),
  };
}
