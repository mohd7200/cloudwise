'use client';

export const usd = (n, d = 2) =>
  Number.isFinite(n)
    ? n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: d, maximumFractionDigits: d })
    : '-';

export const pct = (n, d = 1) => (Number.isFinite(n) ? `${n.toFixed(d)}%` : '-');

// Updates CSS variables for the warm cursor-tracking hover light
export function trackLight(e) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
}

export const Card = ({ title, subtitle, children, className = '' }) => (
  <section className={`card ${className}`} onMouseMove={trackLight}>
    {title && (
      <div className="mb-3.5 border-b border-cream-200 pb-2.5 dark:border-brand-300/10">
        <h3 className="text-[15px] font-semibold tracking-tight text-brand-800 dark:text-cream-100">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-brand-600/75 dark:text-brand-200/70">{subtitle}</p>}
      </div>
    )}
    {children}
  </section>
);

export const Num = ({ label, value, onChange, min, max, step = 1, unit }) => (
  <label className="block text-sm">
    <span className="font-medium text-brand-700 dark:text-cream-200">
      {label}
      {unit && <span className="ml-1 text-xs font-normal text-brand-500/75 dark:text-brand-300/70">({unit})</span>}
    </span>
    <input
      type="number"
      className="input mt-1"
      value={value}
      min={min}
      max={max}
      step={step}
      onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
    />
  </label>
);

export const Sel = ({ label, value, onChange, options }) => (
  <label className="block text-sm">
    <span className="font-medium text-brand-700 dark:text-cream-200">{label}</span>
    <select className="input mt-1" value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  </label>
);

export const Rating = ({ label, value, onChange, low = 'Low', high = 'High' }) => (
  <label className="block text-sm">
    <span className="flex justify-between font-medium text-brand-700 dark:text-cream-200">
      <span>{label}</span>
      <b className="rounded-md bg-brand-100 px-1.5 py-0.5 text-xs text-brand-700 dark:bg-brand-500/25 dark:text-brand-200">
        {value}/5
      </b>
    </span>
    <input
      type="range"
      min="1"
      max="5"
      step="1"
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="brown-range mt-1.5 w-full cursor-pointer"
    />
    <span className="flex justify-between text-xs text-brand-500/70 dark:text-brand-300/65">
      <span>{low}</span>
      <span>{high}</span>
    </span>
  </label>
);

export const Kpi = ({ label, value, sub, tone = 'text-brand-700 dark:text-brand-300' }) => (
  <div className="kpi-card group" onMouseMove={trackLight}>
    <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-600/75 dark:text-brand-200/70">
      {label}
    </p>
    <p className={`mt-1.5 text-2xl font-bold tracking-tight transition-transform duration-200 group-hover:translate-x-0.5 ${tone}`}>
      {value}
    </p>
    {sub && <p className="mt-1 text-xs text-brand-600/70 dark:text-cream-200/65">{sub}</p>}
  </div>
);

export const Errors = ({ list }) =>
  list?.length ? (
    <div
      role="alert"
      className="rounded-xl border border-red-300 bg-red-50/90 p-3.5 text-sm text-red-900 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-200"
    >
      <b>Fix these inputs to see results:</b>
      <ul className="mt-1 list-disc pl-5">
        {list.map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ul>
    </div>
  ) : null;

export const Note = ({ children }) => (
  <p className="rounded-xl border border-brand-300/65 bg-brand-50 px-3.5 py-2.5 text-xs leading-relaxed text-brand-700 dark:border-brand-300/20 dark:bg-brand-500/10 dark:text-brand-200">
    {children}
  </p>
);
