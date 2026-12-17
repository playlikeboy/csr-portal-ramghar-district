'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell, Legend} from 'recharts';

export interface BarDatum {
  label: string;
  value: number;
  value2?: number;
  color?: string;
  href?: string;
}

const AXIS = {fontSize: 12, fill: 'var(--color-text-secondary)'};
const GRID = 'var(--color-separator-border)';
const ACCENT = 'var(--color-chart-1)';
const SECOND = 'var(--color-orange-500)';

function fmt(v: number, kind: 'count' | 'inr') {
  if (kind === 'count') return v.toLocaleString('en-IN');
  if (v >= 1e7) return `₹${(v / 1e7).toFixed(2)} Cr`;
  if (v >= 1e5) return `₹${(v / 1e5).toFixed(1)} L`;
  return `₹${v.toLocaleString('en-IN')}`;
}

export function HBarChart({
  data,
  kind = 'count',
  label,
  series = ['Value'],
  height,
}: {
  data: BarDatum[];
  kind?: 'count' | 'inr';
  label: string;
  series?: [string] | [string, string];
  height?: number;
}) {
  const router = useRouter();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const h = height ?? Math.max(160, data.length * (series.length > 1 ? 44 : 34) + 40);
  return (
    <figure aria-label={label} className="m-0 w-full" style={{height: h}}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{top: 4, right: 24, bottom: 4, left: 8}}
          barCategoryGap={6}
          onMouseMove={(s) => setHoveredIdx(typeof s?.activeTooltipIndex === 'number' ? s.activeTooltipIndex : null)}
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <CartesianGrid horizontal={false} stroke={GRID} strokeDasharray="3 3" />
          <XAxis type="number" tick={AXIS} tickFormatter={(v: number) => fmt(v, kind)} />
          <YAxis type="category" dataKey="label" tick={AXIS} width={150} interval={0} />
          <Tooltip
            formatter={(v) => fmt(Number(v), kind)}
            cursor={{fill: 'var(--color-portal-surface-tint)'}}
            contentStyle={{background: 'var(--color-background-primary-default)', border: '1px solid var(--color-border-button-default)', borderRadius: 0, fontSize: 12}}
          />
          {series.length > 1 ? <Legend wrapperStyle={{fontSize: 12}} /> : null}
          <Bar
            dataKey="value"
            name={series[0]}
            radius={0}
            fill={ACCENT}
            cursor="pointer"
            onClick={(d: unknown) => {
              const href = (d as {payload?: BarDatum})?.payload?.href;
              if (href) router.push(href);
            }}
          >
            {series.length === 1
              ? data.map((d, idx) => (
                  <Cell
                    key={d.label}
                    fill={d.color ?? ACCENT}
                    fillOpacity={hoveredIdx !== null && hoveredIdx !== idx ? 0.48 : 1}
                    stroke={hoveredIdx === idx ? 'var(--color-portal-navy)' : 'none'}
                    strokeWidth={hoveredIdx === idx ? 1.5 : 0}
                  />
                ))
              : null}
          </Bar>
          {series.length > 1 ? <Bar dataKey="value2" name={series[1]} radius={0} fill={SECOND} /> : null}
        </BarChart>
      </ResponsiveContainer>
    </figure>
  );
}
