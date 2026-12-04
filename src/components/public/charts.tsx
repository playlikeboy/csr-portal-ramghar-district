'use client';

import {useRouter} from 'next/navigation';
import {ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell, Legend} from 'recharts';

export interface BarDatum {
  label: string;
  value: number;
  /** Optional second series (e.g. verified vs reported). */
  value2?: number;
  color?: string;
  href?: string;
}

const AXIS = {fontSize: 12, fill: 'var(--color-text-secondary, #555)'};
const GRID = 'var(--color-border, #ddd)';
const ACCENT = 'var(--color-data-categorical-teal, #0e5e4f)';
const SECOND = 'var(--color-data-categorical-orange, #c96a12)';

function fmt(v: number, kind: 'count' | 'inr') {
  if (kind === 'count') return v.toLocaleString('en-IN');
  if (v >= 1e7) return `₹${(v / 1e7).toFixed(2)} Cr`;
  if (v >= 1e5) return `₹${(v / 1e5).toFixed(1)} L`;
  return `₹${v.toLocaleString('en-IN')}`;
}

/**
 * Horizontal bar chart. Bars with an href are clickable and drill down to the next level.
 * Every chart is paired with a table on the page, so it is never the only way to read the data.
 */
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
  const h = height ?? Math.max(160, data.length * (series.length > 1 ? 44 : 34) + 40);
  return (
    <figure aria-label={label} style={{margin: 0, width: '100%', height: h}}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{top: 4, right: 24, bottom: 4, left: 8}} barCategoryGap={6}>
          <CartesianGrid horizontal={false} stroke={GRID} strokeDasharray="3 3" />
          <XAxis type="number" tick={AXIS} tickFormatter={(v: number) => fmt(v, kind)} />
          <YAxis type="category" dataKey="label" tick={AXIS} width={150} interval={0} />
          <Tooltip formatter={(v) => fmt(Number(v), kind)} cursor={{fill: 'var(--color-background-muted, #f3f3f3)'}} />
          {series.length > 1 ? <Legend wrapperStyle={{fontSize: 12}} /> : null}
          <Bar
            dataKey="value"
            name={series[0]}
            radius={[0, 4, 4, 0]}
            fill={ACCENT}
            cursor="pointer"
            onClick={(d: unknown) => {
              const href = (d as {payload?: BarDatum})?.payload?.href;
              if (href) router.push(href);
            }}
          >
            {series.length === 1 ? data.map((d) => <Cell key={d.label} fill={d.color ?? ACCENT} />) : null}
          </Bar>
          {series.length > 1 ? <Bar dataKey="value2" name={series[1]} radius={[0, 4, 4, 0]} fill={SECOND} /> : null}
        </BarChart>
      </ResponsiveContainer>
    </figure>
  );
}
