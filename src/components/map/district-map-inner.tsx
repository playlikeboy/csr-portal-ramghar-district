'use client';

import {useEffect, useRef} from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type {MapPoint, MapBlock} from './district-map';
import {SECTOR_COLOR_VAR} from './colors';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]!);

/** Leaflet + OpenStreetMap renderer with rich hover tooltips & marker spotlighting. */
export default function DistrictMapInner({points, blocks, height}: {points: MapPoint[]; blocks: MapBlock[]; height: number}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!ref.current || mapRef.current) return;
    const map = L.map(ref.current, {scrollWheelZoom: false, attributionControl: true}).setView([23.63, 85.55], 10);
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
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    for (const b of blocks) {
      if (b.lat == null || b.lng == null) continue;
      const circle = L.circle([b.lat, b.lng], {
        radius: 5500,
        color: 'var(--color-accent-600)',
        weight: 1.5,
        fillOpacity: 0.07,
        dashArray: '4 4',
      })
        .bindTooltip(
          `<strong>${esc(b.name)}${b.nameHi ? ` · ${esc(b.nameHi)}` : ''}</strong><br/>${b.count} CSR project${b.count === 1 ? '' : 's'}`,
          {direction: 'top', sticky: true},
        )
        .addTo(layer);
      circle.on('mouseover', () => circle.setStyle({fillOpacity: 0.18, weight: 2.5}));
      circle.on('mouseout', () => circle.setStyle({fillOpacity: 0.07, weight: 1.5}));
      L.marker([b.lat, b.lng], {
        icon: L.divIcon({
          className: '',
          html: `<strong style="font:600 12px var(--font-sans);color:var(--color-text-primary);background:var(--color-background-primary-default);padding:2px 6px;border:1px solid var(--color-border-button-default);white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,0.12)">${esc(b.name)} · ${b.count}</strong>`,
          iconSize: [0, 0],
        }),
        interactive: false,
      }).addTo(layer);
    }
    const bounds: L.LatLngExpression[] = [];
    for (const p of points) {
      if (p.lat == null || p.lng == null) continue;
      const idx = points.filter((x) => x.approx && x.block === p.block).indexOf(p);
      const lat = p.approx ? p.lat + Math.sin(idx * 2.1) * 0.012 : p.lat;
      const lng = p.approx ? p.lng + Math.cos(idx * 2.1) * 0.012 : p.lng;
      bounds.push([lat, lng]);
      const color = SECTOR_COLOR_VAR[p.sector] ?? 'var(--color-accent-600)';
      const baseRadius = p.approx ? 7 : 9;
      const baseOpacity = p.approx ? 0.42 : 0.82;
      const marker = L.circleMarker([lat, lng], {
        radius: baseRadius,
        color,
        weight: 2,
        fillColor: color,
        fillOpacity: baseOpacity,
        dashArray: p.approx ? '3 3' : undefined,
      })
        .bindTooltip(
          `<div style="min-width:180px"><strong>${esc(p.title)}</strong><br/><span>${esc(p.sectorLabel)} · ${esc(p.statusLabel)}</span><br/><span>${esc(p.block)} block</span>${p.meta ? `<br/><span>${esc(p.meta)}</span>` : ''}</div>`,
          {direction: 'top', offset: [0, -6]},
        )
        .bindPopup(
          `<strong>${esc(p.title)}</strong><br/><span>${esc(p.sectorLabel)} · ${esc(p.statusLabel)}</span><br/><span>${esc(p.block)} block${p.approx ? ' · location shown at block level' : ''}</span>${p.meta ? `<br/><span>${esc(p.meta)}</span>` : ''}<br/><a href="${encodeURI(p.href)}">Open project →</a>`,
        )
        .addTo(layer);

      marker.on('mouseover', () => {
        marker.setStyle({radius: baseRadius + 4, weight: 3, fillOpacity: 1});
        marker.bringToFront();
      });
      marker.on('mouseout', () => {
        marker.setStyle({radius: baseRadius, weight: 2, fillOpacity: baseOpacity});
      });
    }
    if (bounds.length > 1) map.fitBounds(L.latLngBounds(bounds), {padding: [40, 40], maxZoom: 12});
  }, [points, blocks]);

  return (
    <div
      ref={ref}
      style={{height}}
      className="w-full"
      aria-label="Map of Ramgarh district projects"
      role="region"
      tabIndex={0}
    />
  );
}
