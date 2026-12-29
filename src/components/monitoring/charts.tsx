'use client';

import {useRouter} from 'next/navigation';
import {ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend, Cell} from 'recharts';
import {EmptyStateCard} from '@/components/ui/common';

export const SERIES_COLORS = [
  'var(--color-chart-1)',
  'var(--color-orange-500)',
  'var(--color-chart-6)',
  'var(--color-chart-5)',
  'var(--color-chart-7)',
  'var(--color-chart-3)',
  'var(--color-chart-4)',
];

const compactINR = (n: number) => (n >= 1e7 ? `₹${(n / 1e7).toFixed(1)}Cr` : n >= 1e5 ? `₹${(n / 1e5).toFixed(1)}L` : `₹${Math.round(n).toLocaleString('en-IN')}`);
const fmt = (kind: 'inr' | 'number') => (v: number) => (kind === 'inr' ? compactINR(v) : v.toLocaleString('en-IN'));

const axisTick = {fill: 'var(--color-text-secondary)', fontSize: 12};
const tooltipStyle = {background: 'var(--color-background-primary-default)', border: '1px solid var(--color-border-button-default)', borderRadius: 12, color: 'var(--color-text-primary)'};

export interface Datum {
  label: string;
  href?: string;
  [series: string]: string | number | undefined;
}

export function GroupedBars({
  data,
  series,
  kind = 'inr',
  height = 300,
  caption,
}: {
  data: Datum[];
  series: Array<{key: string; label: string}>;
  kind?: 'inr' | 'number';
  height?: number;
  caption?: string;
}) {
  const router = useRouter();
  if (data.length === 0) return <EmptyStateCard title="No data for the current filters" />;
  return (
    <div className="flex flex-col gap-1.5">
      <ResponsiveContainer width="100%" height={height}>
        <BarChart
          data={data}
          margin={{top: 8, right: 8, bottom: 8, left: 8}}
          onClick={(state) => {
            const idx = typeof state?.activeTooltipIndex === 'number' ? state.activeTooltipIndex : Number(state?.activeTooltipIndex);
            const href = Number.isFinite(idx) ? data[idx]?.href : undefined;
            if (href) router.push(href);
          }}>
          <CartesianGrid stroke="var(--color-separator-border)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tick={axisTick} interval={0} angle={data.length > 5 ? -20 : 0} textAnchor={data.length > 5 ? 'end' : 'middle'} height={data.length > 5 ? 60 : 30} />
          <YAxis tick={axisTick} tickFormatter={fmt(kind)} width={70} />
          <Tooltip formatter={(v) => fmt(kind)(Number(v))} contentStyle={tooltipStyle} cursor={{fill: 'var(--color-background-secondary-default)'}} />
          {series.length > 1 ? <Legend wrapperStyle={{fontSize: 12}} /> : null}
          {series.map((s, i) => (
            <Bar key={s.key} dataKey={s.key} name={s.label} fill={SERIES_COLORS[i % SERIES_COLORS.length]} radius={[3, 3, 0, 0]} cursor="pointer" />
          ))}
        </BarChart>
      </ResponsiveContainer>
      {caption ? <p className="text-caption-1-regular text-text-tertiary">{caption}</p> : null}
    </div>
  );
}

export function RankedBars({data, kind = 'number', height}: {data: Array<{label: string; value: number; href?: string}>; kind?: 'inr' | 'number'; height?: number}) {
  const router = useRouter();
  if (data.length === 0) return <EmptyStateCard title="No data for the current filters" />;
  return (
    <ResponsiveContainer width="100%" height={height ?? Math.max(160, data.length * 36)}>
      <BarChart data={data} layout="vertical" margin={{top: 4, right: 16, bottom: 4, left: 8}}>
        <CartesianGrid stroke="var(--color-separator-border)" strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" tick={axisTick} tickFormatter={fmt(kind)} allowDecimals={false} />
        <YAxis type="category" dataKey="label" tick={axisTick} width={150} />
        <Tooltip formatter={(v) => fmt(kind)(Number(v))} contentStyle={tooltipStyle} cursor={{fill: 'var(--color-background-secondary-default)'}} />
        <Bar dataKey="value" radius={[0, 3, 3, 0]} cursor="pointer" onClick={(_, i) => data[i]?.href && router.push(data[i].href!)}>
          {data.map((d, i) => (
            <Cell key={d.label} fill={SERIES_COLORS[i % SERIES_COLORS.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
