'use client';
import { Bar, BarChart, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
const tick = { fill: 'currentColor', fontSize: 12 };
const tip = { contentStyle: { borderRadius: 8, border: '1px solid rgba(128,128,128,.3)', background: 'rgba(17,24,51,.95)', color: '#fff' } };

export function CostChart({ results }) {
  const data = results.map((r) => ({ name: r.name, Compute: +r.compute.toFixed(2), Storage: +r.storage.toFixed(2), Bandwidth: +r.bandwidth.toFixed(2) }));
  return (
    <div className="h-72 w-full text-slate-500 dark:text-slate-400">
      <ResponsiveContainer><BarChart data={data}><CartesianGrid strokeDasharray="3 3" opacity={0.2} /><XAxis dataKey="name" tick={tick} /><YAxis tick={tick} tickFormatter={(v) => `$${v}`} /><Tooltip {...tip} formatter={(v) => `$${v}`} /><Legend />
        <Bar dataKey="Compute" stackId="a" fill="#3b82f6" /><Bar dataKey="Storage" stackId="a" fill="#8b5cf6" /><Bar dataKey="Bandwidth" stackId="a" fill="#06b6d4" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer>
    </div>
  );
}

export function ScaleChart({ rows }) {
  return (
    <div className="h-72 w-full text-slate-500 dark:text-slate-400">
      <ResponsiveContainer><ComposedChart data={rows}><CartesianGrid strokeDasharray="3 3" opacity={0.2} /><XAxis dataKey="label" tick={tick} interval={2} />
        <YAxis yAxisId="l" tick={tick} label={{ value: 'req/s', angle: -90, position: 'insideLeft', fill: 'currentColor' }} /><YAxis yAxisId="r" orientation="right" tick={tick} allowDecimals={false} label={{ value: 'instances', angle: 90, position: 'insideRight', fill: 'currentColor' }} />
        <Tooltip {...tip} /><Legend />
        <Bar yAxisId="r" dataKey="instances" name="Instances" fill="#8b5cf6" opacity={0.35} />
        <Line yAxisId="l" type="monotone" dataKey="traffic" name="Traffic" stroke="#3b82f6" strokeWidth={2} dot={false} />
        <Line yAxisId="l" type="stepAfter" dataKey="capacity" name="Capacity" stroke="#10b981" strokeWidth={2} dot={false} strokeDasharray="5 3" /></ComposedChart></ResponsiveContainer>
    </div>
  );
}
