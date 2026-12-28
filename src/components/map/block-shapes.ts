import {BLOCK_BOUNDARIES, DISTRICT_BOUNDARY, type BoundaryPoint} from './ramgarh-boundaries';

/** Widest open spot inside each block, so a name fits without crossing a border. [latitude, longitude]. */
export const BLOCK_LABEL_POINTS: Readonly<Record<string, BoundaryPoint>> = {
  Mandu: [23.692, 85.5189],
  Patratu: [23.6116, 85.3478],
  Ramgarh: [23.6227, 85.5482],
  Chitarpur: [23.5846, 85.6548],
  Dulmi: [23.5301, 85.6198],
  Gola: [23.5017, 85.759],
};

export interface BlockShape {
  name: string;
  path: string;
  labelX: number;
  labelY: number;
}

export interface DistrictShape {
  width: number;
  height: number;
  outline: string;
  blocks: BlockShape[];
}

interface Extent {
  south: number;
  north: number;
  west: number;
  east: number;
}

function extentOf(points: readonly BoundaryPoint[]): Extent {
  const lats = points.map(([lat]) => lat);
  const lngs = points.map(([, lng]) => lng);
  return {south: Math.min(...lats), north: Math.max(...lats), west: Math.min(...lngs), east: Math.max(...lngs)};
}

const round = (value: number): number => Math.round(value * 10) / 10;

/** Turns the district boundaries into SVG paths `width` units wide. Height follows from the district's real proportions. */
export function districtShape(width: number, padding = 0): DistrictShape {
  const {south, north, west, east} = extentOf(DISTRICT_BOUNDARY);
  // A degree of longitude is shorter than a degree of latitude away from the equator.
  const squeeze = Math.cos((((south + north) / 2) * Math.PI) / 180);
  const scale = (width - padding * 2) / ((east - west) * squeeze);
  const place = ([lat, lng]: BoundaryPoint): [number, number] => [
    round(padding + (lng - west) * squeeze * scale),
    round(padding + (north - lat) * scale),
  ];
  const trace = (ring: readonly BoundaryPoint[]): string => `M${ring.map((point) => place(point).join(' ')).join('L')}Z`;

  return {
    width,
    height: Math.ceil((north - south) * scale + padding * 2),
    outline: trace(DISTRICT_BOUNDARY),
    blocks: BLOCK_BOUNDARIES.map(({name, rings}) => {
      const [labelX, labelY] = place(BLOCK_LABEL_POINTS[name] ?? rings[0][0]);
      return {name, path: rings.map(trace).join(''), labelX, labelY};
    }),
  };
}
