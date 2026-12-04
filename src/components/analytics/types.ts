/** Serializable view-model passed from the analytics server page to client components. */
export type MeasureKind = 'number' | 'money' | 'percent';

export interface MeasureDef {
  key: string;
  label: string;
  kind: MeasureKind;
  definition: string;
}

export interface ExplorerRow {
  key: string;
  label: string;
  values: Record<string, number | null>;
  drillHref: string | null; // null at project level
  projectHref: string | null; // project detail at project level
  projectsHref: string; // project list filtered to this group
  compareHref: string; // toggles this row in comparison
  isCompared: boolean;
}

export interface ExplorerData {
  dimension: string;
  dimensionLabel: string;
  levelLabel: string;
  nextLevelLabel: string | null;
  measure: string;
  chart: 'bar' | 'donut' | 'stacked';
  pivotBy: 'stage' | 'sector';
  measures: MeasureDef[];
  dimensions: Array<{key: string; label: string; href: string}>;
  breadcrumbs: Array<{label: string; href: string}>;
  rows: ExplorerRow[];
  totals: Record<string, number | null>;
  pivot: {
    columns: Array<{key: string; label: string}>;
    matrix: Array<{key: string; label: string; cells: Array<number | null>; total: number | null; drillHref: string | null}>;
    columnTotals: Array<number | null>;
    grandTotal: number | null;
  };
  stacked: Array<Record<string, number | string>>; // label + one key per pivot column
  trend: Array<{period: string; value: number; count: number}>;
  compare: Array<{label: string; values: Record<string, number | null>}>;
  clearCompareHref: string;
  projectsHref: string;
  basisLabel: string;
  scopeCount: number;
  hasDemoData: boolean;
}
