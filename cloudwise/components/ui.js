'use client';
export const usd = (n, d = 2) => (Number.isFinite(n) ? n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: d, maximumFractionDigits: d }) : '-');
export const pct = (n, d = 1) => (Number.isFinite(n) ? `${n.toFixed(d)}%` : '-');

export const Card = ({ title, subtitle, children, className = '' }) => (
  <section className={`card ${className}`}>
    {title && <div className="mb-3"><h3 className="font-semibold">{title}</h3>{subtitle && <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}</div>}
    {children}
  </section>
);
export const Num = ({ label, value, onChange, min, max, step = 1, unit }) => (
  <label className="block text-sm">
    <span className="text-slate-600 dark:text-slate-300">{label}{unit && <span className="ml-1 text-xs text-slate-400">({unit})</span>}</span>
    <input type="number" className="input mt-1" value={value} min={min} max={max} step={step} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} />
  </label>
);
export const Sel = ({ label, value, onChange, options }) => (
  <label className="block text-sm">
    <span className="text-slate-600 dark:text-slate-300">{label}</span>
    <select className="input mt-1" value={value} onChange={(e) => onChange(e.target.value)}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
  </label>
);
export const Rating = ({ label, value, onChange, low = 'Low', high = 'High' }) => (
  <label className="block text-sm">
    <span className="flex justify-between text-slate-600 dark:text-slate-300"><span>{label}</span><b className="text-brand-500">{value}/5</b></span>
    <input type="range" min="1" max="5" step="1" value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 w-full accent-brand-500" />
    <span className="flex justify-between text-xs text-slate-400"><span>{low}</span><span>{high}</span></span>
  </label>
);
export const Kpi = ({ label, value, sub, tone = 'text-brand-500' }) => (
  <div className="card"><p className="text-xs text-slate-500 dark:text-slate-400">{label}</p><p className={`mt-1 text-2xl font-bold ${tone}`}>{value}</p>{sub && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{sub}</p>}</div>
);
export const Errors = ({ list }) => list?.length ? (
  <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
    <b>Fix these inputs to see results:</b><ul className="mt-1 list-disc pl-5">{list.map((e) => <li key={e}>{e}</li>)}</ul></div>) : null;
export const Note = ({ children }) => (
  <p className="rounded-lg border border-amber-300/60 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200">{children}</p>
);
