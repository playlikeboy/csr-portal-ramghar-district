'use client';

import {useEffect, useRef} from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type {MapPoint, MapBlock} from './district-map';
import {BLOCK_LABEL_POINTS} from './block-shapes';
import {BLOCK_COLOR_VAR, SECTOR_COLOR_VAR} from './colors';
import {BLOCK_BOUNDARIES, DISTRICT_BOUNDARY, type BoundaryPoint} from './ramgarh-boundaries';

export interface DistrictMapInnerProps {
  points: MapPoint[];
  blocks: MapBlock[];
  /** Block to zoom to; null shows the whole district. */
  focusBlock: string | null;
  isHi: boolean;
  onPickBlock: (name: string) => void;
}

const FIT_PADDING: L.PointTuple = [10, 10];
const FILL_IDLE = 0.16;
const FILL_HOVER = 0.34;
/** A ring around the whole world. The district is cut out of it, so everything outside looks faded. */
const WORLD: L.LatLngTuple[] = [
  [-85, -180],
  [-85, 180],
  [85, 180],
  [85, -180],
];

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]!);
const latLngs = (ring: readonly BoundaryPoint[]): L.LatLngTuple[] => ring.map(([lat, lng]) => [lat, lng]);
const ringsOf = (name: string) => BLOCK_BOUNDARIES.find((b) => b.name === name)?.rings.map(latLngs) ?? [];
const districtBounds = () => L.latLngBounds(latLngs(DISTRICT_BOUNDARY));

const countLabel = (count: number, isHi: boolean) => (isHi ? `${count} परियोजनाएँ` : `${count} CSR project${count === 1 ? '' : 's'}`);

function drawBlock(layer: L.LayerGroup, name: string, block: MapBlock | undefined, isHi: boolean, onPick: (name: string) => void): void {
  const color = BLOCK_COLOR_VAR[name] ?? 'var(--color-portal-active)';
  const label = isHi && block?.nameHi ? block.nameHi : name;
  const polygon = L.polygon(ringsOf(name), {color, weight: 2, fillColor: color, fillOpacity: FILL_IDLE}).addTo(layer);
  if (block) polygon.bindTooltip(`<strong>${esc(label)}</strong><br/>${countLabel(block.count, isHi)}`, {direction: 'top', sticky: true});
  polygon.on('mouseover', () => polygon.setStyle({fillOpacity: FILL_HOVER, weight: 3.5}));
  polygon.on('mouseout', () => polygon.setStyle({fillOpacity: FILL_IDLE, weight: 2}));
  polygon.on('click', () => onPick(name));

  const at = BLOCK_LABEL_POINTS[name];
  if (!at) return;
  const count = block ? `<span class="district-map-count">${block.count}</span>` : '';
  L.marker([at[0], at[1]], {
    icon: L.divIcon({className: 'district-map-label', html: `<span>${esc(label)}${count}</span>`, iconSize: [0, 0]}),
    interactive: false,
    keyboard: false,
  }).addTo(layer);
}

function drawDistrict(layer: L.LayerGroup): void {
  L.polygon([WORLD, latLngs(DISTRICT_BOUNDARY)], {stroke: false, fillColor: 'var(--color-background-full)', fillOpacity: 0.62, interactive: false}).addTo(layer);
  const edge = latLngs(DISTRICT_BOUNDARY);
  L.polygon(edge, {color: 'var(--color-portal-navy-foreground)', weight: 7, opacity: 0.9, fill: false, interactive: false}).addTo(layer);
  L.polygon(edge, {color: 'var(--color-portal-navy)', weight: 3.5, fill: false, interactive: false}).addTo(layer);
}

/** Projects shown at block level share one coordinate, so they are fanned out in a small ring. */
function spread(p: MapPoint, points: MapPoint[]): L.LatLngTuple | null {
  if (p.lat == null || p.lng == null) return null;
  if (!p.approx) return [p.lat, p.lng];
  const index = points.filter((x) => x.approx && x.block === p.block).indexOf(p);
  return [p.lat + Math.sin(index * 2.1) * 0.012, p.lng + Math.cos(index * 2.1) * 0.012];
}

function drawPoint(layer: L.LayerGroup, p: MapPoint, at: L.LatLngTuple, isHi: boolean): void {
  const color = SECTOR_COLOR_VAR[p.sector] ?? 'var(--color-accent-600)';
  const rest = {radius: p.approx ? 8 : 9, weight: 2, fillOpacity: p.approx ? 0.55 : 0.9};
  const blockLine = isHi ? `${esc(p.block)} प्रखंड` : `${esc(p.block)} block`;
  const approxLine = p.approx ? (isHi ? ' · स्थान प्रखंड स्तर पर' : ' · location shown at block level') : '';
  const meta = p.meta ? `<br/><span>${esc(p.meta)}</span>` : '';
  const heading = `<strong>${esc(p.title)}</strong><br/><span>${esc(p.sectorLabel)} · ${esc(p.statusLabel)}</span><br/><span>${blockLine}`;
  const marker = L.circleMarker(at, {
    ...rest,
    color: 'var(--color-portal-navy-foreground)',
    fillColor: color,
    dashArray: p.approx ? '3 3' : undefined,
  })
    .bindTooltip(`<div class="district-map-tip">${heading}</span>${meta}</div>`, {direction: 'top', offset: [0, -6]})
    .bindPopup(`${heading}${approxLine}</span>${meta}<br/><a href="${encodeURI(p.href)}">${isHi ? 'परियोजना देखें' : 'Open project'} →</a>`)
    .addTo(layer);
  marker.on('mouseover', () => {
    marker.setStyle({weight: 3, fillOpacity: 1});
    marker.setRadius(rest.radius + 4);
    marker.bringToFront();
  });
  marker.on('mouseout', () => {
    marker.setStyle({weight: rest.weight, fillOpacity: rest.fillOpacity});
    marker.setRadius(rest.radius);
  });
}

/** Leaflet + OpenStreetMap map with the real district and block boundaries. */
export default function DistrictMapInner({points, blocks, focusBlock, isHi, onPickBlock}: DistrictMapInnerProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const hasFramedRef = useRef(false);

  useEffect(() => {
    if (!ref.current || mapRef.current) return;
    const map = L.map(ref.current, {scrollWheelZoom: false, attributionControl: true, zoomSnap: 0.1}).fitBounds(districtBounds(), {padding: FIT_PADDING});
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 17,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    map.on('focus', () => map.scrollWheelZoom.enable());
    map.on('blur', () => map.scrollWheelZoom.disable());
    mapRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);
    return () => {
      map.remove();
      mapRef.current = null;
      hasFramedRef.current = false;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    layer.clearLayers();
    drawDistrict(layer);
    for (const {name} of BLOCK_BOUNDARIES) drawBlock(layer, name, blocks.find((b) => b.name === name), isHi, onPickBlock);
    for (const p of points) {
      const at = spread(p, points);
      if (at) drawPoint(layer, p, at, isHi);
    }
  }, [points, blocks, isHi, onPickBlock]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const rings = focusBlock ? ringsOf(focusBlock) : [];
    const bounds = rings.length > 0 ? L.latLngBounds(rings.flat()) : districtBounds();
    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // The first view is set at once. Animating it leaves the labels behind when the tab opens in the background.
    map.fitBounds(bounds, {padding: FIT_PADDING, animate: hasFramedRef.current && !isStill});
    hasFramedRef.current = true;
  }, [focusBlock]);

  return (
    <div
      ref={ref}
      className="district-map h-full w-full"
      aria-label={isHi ? 'रामगढ़ ज़िले की परियोजनाओं का नक्शा' : 'Map of Ramgarh district projects'}
      role="region"
      tabIndex={0}
    />
  );
}
