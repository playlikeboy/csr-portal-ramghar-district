import {BLOCK_BOUNDARIES, DISTRICT_BOUNDARY} from '../../src/components/map/ramgarh-boundaries.ts';
import {C, bush, cloud, g, line, move, path, pin, r1, rect, sal, sky, tree} from './kit.mjs';

/** The district drawn from its real block boundaries, as a raised model on a table. */

const FILLS = {Mandu: 'hillMid', Patratu: 'lake', Ramgarh: 'gold', Chitarpur: 'toneRose', Dulmi: 'hillNear', Gola: 'roof'};
const FRAME = {x: 60, y: 22, width: 520, height: 330};

const lats = DISTRICT_BOUNDARY.map(([lat]) => lat);
const lngs = DISTRICT_BOUNDARY.map(([, lng]) => lng);
const [south, north, west, east] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
const shrink = Math.cos((((south + north) / 2) * Math.PI) / 180);
const scale = Math.min(FRAME.width / ((east - west) * shrink), FRAME.height / (north - south));
const left = FRAME.x + (FRAME.width - (east - west) * shrink * scale) / 2;
const top = FRAME.y + (FRAME.height - (north - south) * scale) / 2;

const place = ([lat, lng]) => [r1(left + (lng - west) * shrink * scale), r1(top + (north - lat) * scale)];
const outline = (ring) => `M${ring.map((point) => place(point).join(' ')).join('L')}z`;

/** Middle of the bounding box; close enough for a pin on these compact shapes. */
function middle(ring) {
  const points = ring.map(place);
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
}

function mapDistrict() {
  const district = outline(DISTRICT_BOUNDARY);
  const base = [11, 8, 5, 2].map((dy) => path(district, dy === 11 ? C.night : C.forest, `transform="translate(0 ${dy})"${dy === 11 ? ' opacity=".18"' : ''}`)).join('');
  const blocks = BLOCK_BOUNDARIES.map(({name, rings}) => path(rings.map(outline).join(''), g(FILLS[name]), `stroke="${C.white}" stroke-width="2.4" stroke-linejoin="round"`)).join('');
  const edge = line(district, C.forest, 2.6);
  const pins = BLOCK_BOUNDARIES.map(({rings}, i) => {
    const [x, y] = middle(rings[0]);
    return move('bob', 2.4, -i * 0.5, pin(x, y + 8, 0.95, 0.2 + i * 0.14));
  }).join('');
  return (
    sky(640, 400, 'day') + cloud(40, 40, 0.8) + cloud(520, 34, 0.7, 18, -6) + path('M0 330C160 304 420 306 640 326V400H0z', g('hillFar')) + rect(0, 366, 640, 34, g('hillMid')) +
    base + blocks + edge + pins + sal(44, 378, 1) + tree(592, 382, 1.1, {delay: -2}) + bush(84, 384, 1) + bush(552, 388, 0.9)
  );
}

export const maps = {'map-district': mapDistrict};
