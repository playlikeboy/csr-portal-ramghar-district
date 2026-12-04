'use client';

import {Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis} from 'recharts';
import {Stack} from '@astryxdesign/core/Stack';
import {formatINRCompact, formatNumber} from '@/lib/format';
import type {ExplorerRow, MeasureDef} from './types';

/** Astryx data-visualization palette (prebuilt astryx.css defines these variables). */
export const DATA_COLORS = [
  'var(--color-data-categorical-teal)',
  'var(--color-data-categorical-blue)',
  'var(--color-data-categorical-orange)',
  'var(--color-data-categorical-purple)',
  'var(--color-data-categorical-green)',
  'var(--color-data-categorical-pink)',
  'var(--color-data-categorical-cyan)',
  'var(--color-data-categorical-brown)',
  'var(--color-data-categorical-indigo)',
  'var(--color-data-categorical-red)',
];
const AXIS = {fontSize: 11, fill: 'var(--color-text-secondary)'};
const GRID = 'var(--color-border)';

export const axisFmt = (kind: MeasureDef['kind']) => (v: number) => (kind === 'money' ? formatINRCompact(v) : kind === 'percent' ? `${Math.round(v * 100)}%` : formatNumber(v));
const tipFmt = (kind: MeasureDef['kind']) => (v: unknown) => axisFmt(kind)(Number(v));
const tooltipStyle = {
  contentStyle: {background: 'var(--color-background-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-element)', fontSize: 12},
  labelStyle: {color: 'var(--color-text-primary)', fontWeight: 600},
};

function Frame({height, children}: {height: number; children: React.ReactElement}) {
  return (
    <Stack width="100%" height={height}>
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </Stack>
  );
}

export function BarView({rows, measure, onSelect}: {rows: ExplorerRow[]; measure: MeasureDef; onSelect: (href: string) => void}) {
  const data = rows.slice(0, 20).map((r) => ({name: r.label.length > 34 ? `${r.label.slice(0, 33)}…` : r.label, full: r.label, value: r.values[measure.key] ?? 0, href: r.drillHref ?? r.projectHref ?? r.projectsHref}));
  return (
    <Frame height={Math.max(220, data.length * 30 + 40)}>
      <BarChart data={data} layout="vertical" margin={{left: 8, right: 24, top: 4, bottom: 4}}>
        <CartesianGrid horizontal={false} stroke={GRID} />
        <XAxis type="number" tick={AXIS} tickFormatter={axisFmt(measure.kind)} />
        <YAxis type="category" dataKey="name" width={180} tick={AXIS} />
        <Tooltip formatter={tipFmt(measure.kind)} labelFormatter={(_, p) => (p?.[0]?.payload as {full?: string})?.full ?? ''} {...tooltipStyle} cursor={{fill: 'var(--color-background-muted)'}} />
        <Bar dataKey="value" name={measure.label} radius={[0, 4, 4, 0]} cursor="pointer" onClick={(d) => onSelect((d as unknown as {href: string}).href)}>
          {data.map((_, i) => (
            <Cell key={i} fill={DATA_COLORS[0]} />
          ))}
        </Bar>
      </BarChart>
    </Frame>
  );
}

export function DonutView({rows, measure, onSelect}: {rows: ExplorerRow[]; measure: MeasureDef; onSelect: (href: string) => void}) {
  const sorted = rows.filter((r) => (r.values[measure.key] ?? 0) > 0);
  const top = sorted.slice(0, 9).map((r) => ({name: r.label, value: r.values[measure.key] ?? 0, href: r.drillHref ?? r.projectHref ?? r.projectsHref}));
  const rest = sorted.slice(9).reduce((s, r) => s + (r.values[measure.key] ?? 0), 0);
  const data = rest > 0 ? [...top, {name: 'Others', value: rest, href: ''}] : top;
  if (measure.kind === 'percent') return <BarView rows={rows} measure={measure} onSelect={onSelect} />;
  return (
    <Frame height={320}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="85%" paddingAngle={1} cursor="pointer" onClick={(d) => (d as unknown as {href: string}).href && onSelect((d as unknown as {href: string}).href)}>
          {data.map((_, i) => (
            <Cell key={i} fill={DATA_COLORS[i % DATA_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip formatter={tipFmt(measure.kind)} {...tooltipStyle} />
        <Legend wrapperStyle={{fontSize: 12}} />
      </PieChart>
    </Frame>
  );
}

export function StackedView({data, columns, measure}: {data: Array<Record<string, number | string>>; columns: Array<{key: string; label: string}>; measure: MeasureDef}) {
  const rows = data.slice(0, 20).map((d) => ({...d, label: String(d.label).length > 30 ? `${String(d.label).slice(0, 29)}…` : d.label}));
  return (
    <Frame height={Math.max(240, rows.length * 30 + 80)}>
      <BarChart data={rows} layout="vertical" margin={{left: 8, right: 24, top: 4, bottom: 4}}>
        <CartesianGrid horizontal={false} stroke={GRID} />
        <XAxis type="number" tick={AXIS} tickFormatter={axisFmt(measure.kind)} />
        <YAxis type="category" dataKey="label" width={180} tick={AXIS} />
        <Tooltip formatter={tipFmt(measure.kind)} {...tooltipStyle} cursor={{fill: 'var(--color-background-muted)'}} />
        <Legend wrapperStyle={{fontSize: 12}} />
        {columns.map((c, i) => (
          <Bar key={c.key} dataKey={c.key} name={c.label} stackId="s" fill={DATA_COLORS[i % DATA_COLORS.length]} />
        ))}
      </BarChart>
    </Frame>
  );
}

export function TrendView({data, measure}: {data: Array<{period: string; value: number; count: number}>; measure: MeasureDef}) {
  return (
    <Frame height={280}>
      <LineChart data={data} margin={{left: 8, right: 24, top: 8, bottom: 4}}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="period" tick={AXIS} />
        <YAxis tick={AXIS} tickFormatter={axisFmt(measure.kind)} width={72} />
        <Tooltip formatter={tipFmt(measure.kind)} {...tooltipStyle} />
        <Line type="monotone" dataKey="value" name={measure.label} stroke={DATA_COLORS[0]} strokeWidth={2.5} dot={{r: 3}} />
      </LineChart>
    </Frame>
  );
}

export function CompareView({items, measures}: {items: Array<{label: string; values: Record<string, number | null>}>; measures: MeasureDef[]}) {
  const data = measures.map((m) => ({measure: m.label, ...Object.fromEntries(items.map((it) => [it.label, it.values[m.key] ?? 0]))}));
  return (
    <Frame height={320}>
      <BarChart data={data} margin={{left: 8, right: 16, top: 8, bottom: 4}}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="measure" tick={AXIS} interval={0} angle={-12} textAnchor="end" height={56} />
        <YAxis tick={AXIS} tickFormatter={axisFmt('money')} width={72} />
        <Tooltip formatter={tipFmt('money')} {...tooltipStyle} cursor={{fill: 'var(--color-background-muted)'}} />
        <Legend wrapperStyle={{fontSize: 12}} />
        {items.map((it, i) => (
          <Bar key={it.label} dataKey={it.label} fill={DATA_COLORS[i % DATA_COLORS.length]} radius={[3, 3, 0, 0]} />
        ))}
      </BarChart>
    </Frame>
  );
}
