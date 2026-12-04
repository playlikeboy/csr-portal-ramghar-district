'use client';

import {useEffect, useRef} from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {Stack} from '@astryxdesign/core/Stack';
import type {MapPoint, MapBlock} from './district-map';
import {SECTOR_COLOR_VAR} from './colors';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]!);

/** Leaflet + OpenStreetMap renderer. Imported only on the client (see district-map.tsx). */
export default function DistrictMapInner({points, blocks, height}: {points: MapPoint[]; blocks: MapBlock[]; height: number}) {
  const ref = useRef<HTMLElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!ref.current || mapRef.current) return;
    const map = L.map(ref.current as HTMLElement, {scrollWheelZoom: false, attributionControl: true}).setView([23.63, 85.55], 10);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 17,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors · Positions illustrative',
    }).addTo(map);
    map.on('focus', () => map.scrollWheelZoom.enable());
    map.on('blur', () => map.scrollWheelZoom.disable());
    mapRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    for (const b of blocks) {
      if (b.lat == null || b.lng == null) continue;
      L.circle([b.lat, b.lng], {radius: 5500, color: 'var(--color-accent)', weight: 1, fillOpacity: 0.06, dashArray: '4 4'})
        .bindTooltip(`${esc(b.name)}${b.nameHi ? ` · ${esc(b.nameHi)}` : ''} block (approximate area)`, {direction: 'top'})
        .addTo(layer);
      L.marker([b.lat, b.lng], {
        icon: L.divIcon({className: '', html: `<strong style="font:600 12px var(--font-family-body);color:var(--color-text-primary);background:var(--color-background-surface);padding:2px 6px;border-radius:6px;border:1px solid var(--color-border);white-space:nowrap">${esc(b.name)} · ${b.count}</strong>`, iconSize: [0, 0]}),
        interactive: false,
      }).addTo(layer);
    }
    const bounds: L.LatLngExpression[] = [];
    for (const p of points) {
      if (p.lat == null || p.lng == null) continue;
      // Approximate (sensitive) sites sit at the block centroid; fan them out slightly so each stays clickable.
      const idx = points.filter((x) => x.approx && x.block === p.block).indexOf(p);
      const lat = p.approx ? p.lat + Math.sin(idx * 2.1) * 0.012 : p.lat;
      const lng = p.approx ? p.lng + Math.cos(idx * 2.1) * 0.012 : p.lng;
      bounds.push([lat, lng]);
      const color = SECTOR_COLOR_VAR[p.sector] ?? 'var(--color-accent)';
      L.circleMarker([lat, lng], {radius: p.approx ? 7 : 9, color, weight: 2, fillColor: color, fillOpacity: p.approx ? 0.35 : 0.8, dashArray: p.approx ? '3 3' : undefined})
        .bindPopup(
          `<strong>${esc(p.title)}</strong><br/><span>${esc(p.sectorLabel)} · ${esc(p.statusLabel)}</span><br/><span>${esc(p.block)} block${p.approx ? ' · location shown at block level' : ''}</span>${p.meta ? `<br/><span>${esc(p.meta)}</span>` : ''}<br/><a href="${encodeURI(p.href)}">Open project →</a>`,
        )
        .addTo(layer);
    }
    if (bounds.length > 1) map.fitBounds(L.latLngBounds(bounds), {padding: [40, 40], maxZoom: 12});
  }, [points, blocks]);

  return <Stack ref={ref} height={height} width="100%" aria-label="Map of Ramgarh district projects" role="region" tabIndex={0} />;
}
