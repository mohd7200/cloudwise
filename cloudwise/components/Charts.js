'use client';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const tick = { fill: 'currentColor', fontSize: 12 };
const tip = {
  contentStyle: {
    borderRadius: 12,
    border: '1px solid rgba(212, 180, 140, 0.45)',
    background: 'rgba(35, 23, 16, 0.96)',
    color: '#FAF7F3',
    boxShadow: '0 12px 30px -10px rgba(35, 23, 16, 0.55)',
  },
  labelStyle: { color: '#D4B48C', fontWeight: 600, marginBottom: 4 },
};

export function CostChart({ results }) {
  const data = results.map((r) => ({
    name: r.name,
    Compute: +r.compute.toFixed(2),
    Storage: +r.storage.toFixed(2),
    Bandwidth: +r.bandwidth.toFixed(2),
  }));
  return (
    <div className="h-72 w-full text-brand-700/75 dark:text-brand-200/75">
      <ResponsiveContainer>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(139, 90, 43, 0.16)" />
          <XAxis dataKey="name" tick={tick} axisLine={{ stroke: 'rgba(139, 90, 43, 0.22)' }} />
          <YAxis tick={tick} tickFormatter={(v) => `$${v}`} axisLine={{ stroke: 'rgba(139, 90, 43, 0.22)' }} />
          <Tooltip {...tip} formatter={(v) => `$${v}`} cursor={{ fill: 'rgba(181, 132, 86, 0.10)' }} />
          <Legend />
          <Bar dataKey="Compute" stackId="a" fill="#4A2C1D" />
          <Bar dataKey="Storage" stackId="a" fill="#A06B3B" />
          <Bar dataKey="Bandwidth" stackId="a" fill="#D8B68E" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ScaleChart({ rows }) {
  return (
    <div className="h-72 w-full text-brand-700/75 dark:text-brand-200/75">
      <ResponsiveContainer>
        <ComposedChart data={rows}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(139, 90, 43, 0.16)" />
          <XAxis dataKey="label" tick={tick} interval={2} axisLine={{ stroke: 'rgba(139, 90, 43, 0.22)' }} />
          <YAxis
            yAxisId="l"
            tick={tick}
            axisLine={{ stroke: 'rgba(139, 90, 43, 0.22)' }}
            label={{ value: 'req/s', angle: -90, position: 'insideLeft', fill: 'currentColor' }}
          />
          <YAxis
            yAxisId="r"
            orientation="right"
            tick={tick}
            allowDecimals={false}
            axisLine={{ stroke: 'rgba(139, 90, 43, 0.22)' }}
            label={{ value: 'instances', angle: 90, position: 'insideRight', fill: 'currentColor' }}
          />
          <Tooltip {...tip} cursor={{ fill: 'rgba(181, 132, 86, 0.08)' }} />
          <Legend />
          <Bar yAxisId="r" dataKey="instances" name="Instances" fill="#C99A6B" opacity={0.42} radius={[4, 4, 0, 0]} />
          <Line yAxisId="l" type="monotone" dataKey="traffic" name="Traffic" stroke="#5C3420" strokeWidth={2.5} dot={false} />
          <Line
            yAxisId="l"
            type="stepAfter"
            dataKey="capacity"
            name="Capacity"
            stroke="#5D7B52"
            strokeWidth={2.5}
            dot={false}
            strokeDasharray="6 4"
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
