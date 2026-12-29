'use client';

import {useRouter} from 'next/navigation';
import {Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis, Pie, PieChart, Legend} from 'recharts';

export type ChartColor = 'blue' | 'brown' | 'cyan' | 'green' | 'indigo' | 'orange' | 'pink' | 'purple' | 'red' | 'teal';

const COLOR_VAR: Record<ChartColor, string> = {
  teal: 'var(--color-chart-1)',
  blue: 'var(--color-chart-6)',
  orange: 'var(--color-orange-500)',
  purple: 'var(--color-chart-5)',
  green: 'var(--color-chart-7)',
  pink: 'var(--color-chart-3)',
  cyan: 'var(--color-chart-4)',
  indigo: 'var(--color-chart-9)',
  red: 'var(--color-red-500)',
  brown: 'var(--color-amber-600)',
};

const PALETTE: ChartColor[] = ['teal', 'blue', 'orange', 'purple', 'green', 'pink', 'cyan', 'indigo', 'red', 'brown'];

export interface DrillDatum {
  label: string;
  value: number;
  href?: string;
  secondary?: string;
}

const fmt = (n: number, unit: 'count' | 'inr') =>
  unit === 'inr' ? (n >= 1e7 ? `₹${(n / 1e7).toFixed(2)} Cr` : n >= 1e5 ? `₹${(n / 1e5).toFixed(1)} L` : `₹${n.toLocaleString('en-IN')}`) : n.toLocaleString('en-IN');

export function DrillBarChart({
  data,
  unit = 'count',
  color,
  multicolor,
  layout = 'vertical',
  height = 260,
  label,
}: {
  data: DrillDatum[];
  unit?: 'count' | 'inr';
  color?: ChartColor;
  multicolor?: boolean;
  layout?: 'vertical' | 'horizontal';
  height?: number;
  label: string;
}) {
  const router = useRouter();
  const horizontalBars = layout === 'horizontal';
  return (
    <>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} layout={horizontalBars ? 'vertical' : 'horizontal'} margin={{top: 8, right: 16, bottom: 8, left: horizontalBars ? 8 : 0}} accessibilityLayer>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-separator-border)" vertical={!horizontalBars} horizontal={!horizontalBars} />
          {horizontalBars ? (
            <>
              <XAxis type="number" tickFormatter={(n: number) => fmt(n, unit)} tick={{fontSize: 11, fill: 'var(--color-text-secondary)'}} stroke="var(--color-separator-border)" allowDecimals={false} />
              <YAxis type="category" dataKey="label" width={140} tick={{fontSize: 12, fill: 'var(--color-text-primary)'}} stroke="var(--color-separator-border)" />
            </>
          ) : (
            <>
              <XAxis dataKey="label" tick={{fontSize: 11, fill: 'var(--color-text-primary)'}} interval={0} stroke="var(--color-separator-border)" />
              <YAxis tickFormatter={(n: number) => fmt(n, unit)} width={64} tick={{fontSize: 11, fill: 'var(--color-text-secondary)'}} stroke="var(--color-separator-border)" allowDecimals={false} />
            </>
          )}
          <Tooltip
            cursor={{fill: 'var(--color-background-secondary-default)'}}
            contentStyle={{background: 'var(--color-background-primary-default)', border: '1px solid var(--color-border-button-default)', borderRadius: 12, fontSize: 12}}
            formatter={(value, _n, item) => {
              const d = (item as {payload?: DrillDatum}).payload;
              return [`${fmt(Number(value), unit)}${d?.secondary ? ` · ${d.secondary}` : ''}`, label];
            }}
          />
          <Bar
            dataKey="value"
            radius={horizontalBars ? [0, 4, 4, 0] : [4, 4, 0, 0]}
            cursor="pointer"
            onClick={(d: unknown) => {
              const href = (d as {payload?: DrillDatum})?.payload?.href;
              if (href) router.push(href);
            }}>
            {data.map((d, i) => (
              <Cell key={d.label} fill={COLOR_VAR[multicolor ? PALETTE[i % PALETTE.length] : (color ?? 'teal')]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <tbody>
            {data.map((d) => (
              <tr key={d.label}>
                <th scope="row">{d.label}</th>
                <td>{fmt(d.value, unit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function DrillDonut({data, label, height = 260}: {data: DrillDatum[]; label: string; height?: number}) {
  const router = useRouter();
  return (
    <>
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="label"
            innerRadius="55%"
            outerRadius="85%"
            paddingAngle={1}
            cursor="pointer"
            onClick={(d: unknown) => {
              const href = (d as {payload?: DrillDatum})?.payload?.href ?? (d as DrillDatum)?.href;
              if (href) router.push(href);
            }}>
            {data.map((d, i) => (
              <Cell key={d.label} fill={COLOR_VAR[PALETTE[i % PALETTE.length]]} stroke="var(--color-background-primary-default)" />
            ))}
          </Pie>
          <Tooltip contentStyle={{background: 'var(--color-background-primary-default)', border: '1px solid var(--color-border-button-default)', borderRadius: 12, fontSize: 12}} />
          <Legend iconType="circle" wrapperStyle={{fontSize: 12}} />
        </PieChart>
      </ResponsiveContainer>
      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <tbody>
            {data.map((d) => (
              <tr key={d.label}>
                <th scope="row">{d.label}</th>
                <td>{d.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
