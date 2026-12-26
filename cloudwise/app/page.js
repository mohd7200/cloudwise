'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { adviseDeployment, adviseService, compareCosts, simulateScaling } from '../lib/calc';
import { DEFAULT_SCENARIO } from '../lib/samples';
import { CostSection, Dashboard, DeploySection, ScalingSection, ScenariosSection, ServiceSection } from '../components/Sections';
import { usd } from '../components/ui';

const NAV_GROUPS = [
  {
    title: 'Overview',
    items: [{ id: 'dashboard', label: 'Dashboard', desc: 'KPIs & summary' }],
  },
  {
    title: 'Planning & Cost',
    items: [
      { id: 'cost', label: 'Cost Calculator', desc: '5-cloud compare' },
      { id: 'scaling', label: 'Auto Scaling', desc: '24h simulation' },
    ],
  },
  {
    title: 'Advisors',
    items: [
      { id: 'service', label: 'Service Model', desc: 'IaaS / PaaS / SaaS' },
      { id: 'deploy', label: 'Deployment', desc: 'Public / Hybrid' },
    ],
  },
  {
    title: 'Workspace',
    items: [{ id: 'scenarios', label: 'Scenarios', desc: 'Save & share' }],
  },
];

const ALL_NAV = NAV_GROUPS.flatMap((g) => g.items);

function NavIcon({ id, className = 'h-[18px] w-[18px] shrink-0' }) {
  const props = { className, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' };
  switch (id) {
    case 'dashboard':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case 'cost':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M15 9.5a3 3 0 0 0-3-1.5c-1.7 0-3 .9-3 2s1.3 2 3 2 3 .9 3 2-1.3 2-3 2a3 3 0 0 1-3-1.5" />
          <path d="M12 6v12" />
        </svg>
      );
    case 'scaling':
      return (
        <svg {...props}>
          <polyline points="3 17 9 11 13 15 21 7" />
          <polyline points="15 7 21 7 21 13" />
        </svg>
      );
    case 'service':
      return (
        <svg {...props}>
          <polygon points="12 2 2 7 12 12 22 7 12 2" />
          <polyline points="2 12 12 17 22 12" />
          <polyline points="2 17 12 22 22 17" />
        </svg>
      );
    case 'deploy':
      return (
        <svg {...props}>
          <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
        </svg>
      );
    case 'scenarios':
      return (
        <svg {...props}>
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
        </svg>
      );
    default:
      return null;
  }
}

async function api(url, opts) {
  const r = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...opts });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.details?.length ? `${j.error}: ${j.details.join('; ')}` : j.error || `Request failed (${r.status})`);
  return j;
}
const clone = (o) => JSON.parse(JSON.stringify(o));

export default function Home() {
  const [sc, setSc] = useState(() => clone(DEFAULT_SCENARIO));
  const [section, setSection] = useState('dashboard');
  const [menu, setMenu] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [dark, setDark] = useState(false);
  const [saved, setSaved] = useState({ items: [], loading: true, error: null });
  const [health, setHealth] = useState({ ok: null, commit: '', db: false });
  const [currentId, setCurrentId] = useState(null);
  const [toast, setToast] = useState(null);
  const [busy, setBusy] = useState(false);
  const say = (msg, bad) => {
    setToast({ msg, bad });
    setTimeout(() => setToast(null), 3500);
  };

  const applyTheme = (d) => {
    document.documentElement.classList.toggle('dark', d);
    try {
      localStorage.setItem('cloudwise-theme', d ? 'dark' : 'light');
    } catch {}
  };
  const toggleTheme = () => {
    setDark((d) => {
      applyTheme(!d);
      return !d;
    });
  };

  const refresh = useCallback(async () => {
    try {
      const j = await api('/api/scenarios');
      setSaved({ items: j.items, loading: false, error: null });
    } catch (e) {
      setSaved({ items: [], loading: false, error: e.message });
    }
  }, []);

  const load = useCallback(async (id, silent) => {
    try {
      const j = await api(`/api/scenarios/${id}`);
      setSc({ ...clone(DEFAULT_SCENARIO), ...j.data, name: j.name });
      setCurrentId(j.id);
      window.history.replaceState(null, '', `/?s=${j.id}`);
      if (!silent) say(`Loaded "${j.name}"`);
    } catch (e) {
      say(e.message, true);
    }
  }, []);

  useEffect(() => {
    // Default to Light Mode (Brown + White signature theme) unless user toggled dark
    let d = false;
    try {
      const t = localStorage.getItem('cloudwise-theme');
      if (t) d = t === 'dark';
    } catch {}
    setDark(d);
    document.documentElement.classList.toggle('dark', d);
    refresh();
    fetch('/api/health')
      .then((r) => r.json())
      .then((j) => setHealth({ ok: j.status === 'ok', commit: j.commit || '', db: Boolean(j.databaseConfigured) }))
      .catch(() => setHealth({ ok: false, commit: '', db: false }));
    const id = new URLSearchParams(window.location.search).get('s');
    if (id) {
      load(id, true).then(() => setSection('dashboard'));
    }
  }, [refresh, load]);

  const upd = (group, key, val) => setSc((p) => (group ? { ...p, [group]: { ...p[group], [key]: val } } : { ...p, [key]: val }));
  const { name, ...data } = sc;

  const actions = {
    save: async (asNew) => {
      setBusy(true);
      try {
        const body = JSON.stringify({ name, data });
        const j =
          currentId && !asNew
            ? await api(`/api/scenarios/${currentId}`, { method: 'PUT', body })
            : await api('/api/scenarios', { method: 'POST', body });
        setCurrentId(j.id);
        window.history.replaceState(null, '', `/?s=${j.id}`);
        say(currentId && !asNew ? 'Scenario updated' : 'Scenario saved');
        refresh();
      } catch (e) {
        say(e.message, true);
      } finally {
        setBusy(false);
      }
    },
    load,
    remove: async (id) => {
      try {
        await api(`/api/scenarios/${id}`, { method: 'DELETE' });
        if (id === currentId) {
          setCurrentId(null);
          window.history.replaceState(null, '', '/');
        }
        say('Scenario deleted');
        refresh();
      } catch (e) {
        say(e.message, true);
      }
    },
    share: async (id) => {
      const url = `${window.location.origin}/?s=${id}`;
      try {
        await navigator.clipboard.writeText(url);
        say('Share link copied');
      } catch {
        window.prompt('Copy this share link', url);
      }
    },
    sample: (s) => {
      setSc(clone(s));
      setCurrentId(null);
      window.history.replaceState(null, '', '/');
      say(`Loaded sample "${s.name}"`);
    },
  };

  const cost = useMemo(() => compareCosts(sc.workload, sc.commitment), [sc.workload, sc.commitment]);
  const sim = useMemo(() => simulateScaling(sc.scaling, cost.cheapest?.instanceHourly ?? 0), [sc.scaling, cost]);
  const service = useMemo(() => adviseService(sc.service), [sc.service]);
  const deploy = useMemo(() => adviseDeployment(sc.deploy), [sc.deploy]);
  const go = (id) => {
    setSection(id);
    setMenu(false);
  };
  const activeItem = ALL_NAV.find((n) => n.id === section);

  return (
    <div className={`min-h-screen transition-[padding] duration-300 ${collapsed ? 'lg:pl-20' : 'lg:pl-72'}`}>
      {/* Mobile backdrop */}
      {menu && (
        <div
          className="fixed inset-0 z-30 bg-brand-900/45 backdrop-blur-[2px] transition-opacity lg:hidden"
          onClick={() => setMenu(false)}
        />
      )}

      {/* Advanced Collapsible Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-cream-300/90 bg-white/95 p-3.5 shadow-warm backdrop-blur-xl transition-all duration-300 dark:border-brand-300/15 dark:bg-night-800/95 lg:translate-x-0 ${
          collapsed ? 'lg:w-20' : 'w-72'
        } ${menu ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Brand header */}
        <div className={`mb-5 flex items-center ${collapsed ? 'justify-center' : 'justify-between'} gap-2 px-1`}>
          <div className="flex items-center gap-3 overflow-hidden">
            <div
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-lg font-extrabold text-cream-50 shadow-warm transition-transform duration-200 hover:scale-105"
              style={{ background: 'linear-gradient(135deg, #351f14 0%, #6b3e26 55%, #b58456 100%)' }}
            >
              C
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-[16px] font-bold tracking-tight text-brand-900 dark:text-cream-50">
                  CloudWise
                </p>
                <p className="truncate text-[11px] font-medium text-brand-500/85 dark:text-brand-300/80">
                  Espresso Cloud Advisor
                </p>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              title="Collapse menu"
              className="hidden h-8 w-8 items-center justify-center rounded-lg border border-cream-300 text-brand-600 transition hover:border-brand-400 hover:bg-brand-50 hover:text-brand-900 dark:border-brand-300/20 dark:text-brand-200 dark:hover:bg-night-700 lg:inline-flex"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
          )}
        </div>

        {/* Expand button when collapsed */}
        {collapsed && (
          <button
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            title="Expand menu"
            className="mx-auto mb-4 hidden h-8 w-8 items-center justify-center rounded-lg border border-cream-300 text-brand-600 transition hover:border-brand-400 hover:bg-brand-50 dark:border-brand-300/20 dark:text-brand-200 dark:hover:bg-night-700 lg:inline-flex"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        )}

        {/* Grouped Navigation */}
        <nav className="flex-1 space-y-5 overflow-y-auto pr-0.5" aria-label="Main">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              {!collapsed && (
                <p className="mb-1.5 px-3 text-[10.5px] font-bold uppercase tracking-[0.12em] text-brand-500/75 dark:text-brand-300/65">
                  {group.title}
                </p>
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => go(item.id)}
                      title={collapsed ? item.label : undefined}
                      aria-current={active ? 'page' : undefined}
                      className={`nav-item ${active ? 'nav-item-active' : ''} ${collapsed ? 'justify-center px-0' : ''}`}
                    >
                      <span
                        className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-lg transition-all duration-200 ${
                          active
                            ? 'bg-white/15 text-cream-50'
                            : 'bg-cream-100 text-brand-700 dark:bg-night-700 dark:text-brand-200'
                        }`}
                      >
                        <NavIcon id={item.id} />
                      </span>
                      {!collapsed && (
                        <span className="relative z-10 min-w-0 flex-1">
                          <span className="block truncate leading-tight">{item.label}</span>
                          <span
                            className={`block truncate text-[11px] font-normal ${
                              active ? 'text-cream-100/80' : 'text-brand-500/75 dark:text-brand-300/65'
                            }`}
                          >
                            {item.desc}
                          </span>
                        </span>
                      )}
                      {!collapsed && active && (
                        <span className="relative z-10 h-1.5 w-1.5 rounded-full bg-brand-200 shadow-[0_0_8px_#fff5e6]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom Live Status Card */}
        <div className="mt-4 border-t border-cream-200 pt-3.5 dark:border-brand-300/15">
          {!collapsed ? (
            <div className="rounded-xl border border-cream-300/80 bg-cream-50/90 p-3 text-xs transition hover:border-brand-400/70 hover:shadow-glow dark:border-brand-300/15 dark:bg-night-900/75">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-semibold text-brand-800 dark:text-cream-100">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      health.ok === true
                        ? 'animate-pulse-soft bg-emerald-500 shadow-[0_0_8px_#10b981]'
                        : health.ok === false
                          ? 'bg-red-500'
                          : 'bg-brand-400'
                    }`}
                  />
                  {health.ok === true ? 'API Online' : health.ok === false ? 'API Offline' : 'Checking API'}
                </span>
                {health.commit && (
                  <span className="rounded bg-brand-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-brand-700 dark:bg-brand-500/25 dark:text-brand-200">
                    {health.commit}
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-brand-600/80 dark:text-brand-200/75">
                <span>DB: {health.db ? 'Connected' : 'Not set'}</span>
                <span>Problem 2</span>
              </div>
            </div>
          ) : (
            <div
              title={health.ok ? `API Online (${health.commit})` : 'API Status'}
              className="mx-auto grid h-9 w-9 place-items-center rounded-xl border border-cream-300 bg-cream-50 dark:border-brand-300/20 dark:bg-night-900"
            >
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  health.ok === true ? 'animate-pulse-soft bg-emerald-500' : health.ok === false ? 'bg-red-500' : 'bg-brand-400'
                }`}
              />
            </div>
          )}
        </div>
      </aside>

      {/* Upgraded Sticky Top Bar */}
      <header className="sticky top-0 z-20 border-b border-cream-300/85 bg-white/80 px-4 py-3 backdrop-blur-xl dark:border-brand-300/15 dark:bg-night-900/80 lg:px-6">
        <div className="mx-auto flex max-w-7xl items-center gap-3">
          <button
            className="btn-ghost px-2.5 py-2 lg:hidden"
            aria-label="Open menu"
            onClick={() => setMenu(true)}
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="hidden text-xs font-medium text-brand-500/80 dark:text-brand-300/75 sm:inline">
                CloudWise /
              </span>
              <h1 className="truncate text-lg font-bold tracking-tight text-brand-900 dark:text-cream-50">
                {activeItem.label}
              </h1>
              <span className="hidden rounded-full border border-cream-300 bg-cream-50 px-2.5 py-0.5 text-[11px] font-medium text-brand-700 dark:border-brand-300/20 dark:bg-night-800 dark:text-brand-200 md:inline">
                {sc.name}
                {currentId ? ' • Saved' : ''}
              </span>
            </div>
            <p className="truncate text-xs text-brand-600/70 dark:text-brand-200/70 sm:hidden">
              {sc.name}
              {currentId ? ' (saved)' : ''}
            </p>
          </div>

          {/* Live Estimate Pill in Top Bar */}
          {!cost.errors.length && cost.cheapest && (
            <button
              onClick={() => go('cost')}
              className="hidden items-center gap-2 rounded-full border border-brand-300/70 bg-brand-50/90 px-3 py-1.5 text-xs font-semibold text-brand-800 transition-all hover:border-brand-500 hover:bg-brand-100 hover:shadow-glow dark:border-brand-300/25 dark:bg-night-800 dark:text-brand-200 xl:flex"
            >
              <span className="h-2 w-2 rounded-full bg-brand-600 dark:bg-brand-300" />
              <span>Best: {cost.cheapest.name}</span>
              <span className="text-brand-500 dark:text-brand-300">•</span>
              <span>{usd(cost.cheapest.monthly)}/mo</span>
            </button>
          )}

          {currentId && (
            <button className="btn-ghost hidden sm:inline-flex" onClick={() => actions.share(currentId)}>
              Share
            </button>
          )}

          <button
            className="btn-ghost px-3 py-2"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            title={dark ? 'Switch to Brown & White Light Theme' : 'Switch to Espresso Dark Theme'}
          >
            {dark ? (
              <>
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
                </svg>
                <span className="hidden sm:inline">Espresso</span>
              </>
            )}
          </button>
        </div>

        {/* Quick-access horizontal pill tabs (desktop + mobile friendly) */}
        <div className="mx-auto mt-2.5 flex max-w-7xl items-center gap-1.5 overflow-x-auto pb-0.5 lg:hidden">
          {ALL_NAV.map((item) => (
            <button
              key={item.id}
              onClick={() => go(item.id)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition ${
                section === item.id
                  ? 'bg-brand-700 text-cream-50 shadow-warm'
                  : 'border border-cream-300 bg-white text-brand-700 hover:border-brand-400 hover:bg-brand-50 dark:border-brand-300/20 dark:bg-night-800 dark:text-brand-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main key={section} className="mx-auto max-w-7xl animate-fade p-4 lg:p-6">
        {section === 'dashboard' && <Dashboard {...{ sc, cost, sim, service, deploy, go }} />}
        {section === 'cost' && <CostSection {...{ sc, upd, cost }} />}
        {section === 'scaling' && <ScalingSection {...{ sc, upd, sim, cost }} />}
        {section === 'service' && <ServiceSection {...{ sc, upd, service }} />}
        {section === 'deploy' && <DeploySection {...{ sc, upd, deploy }} />}
        {section === 'scenarios' && (
          <ScenariosSection {...{ sc, saved, currentId, busy, actions }} setName={(v) => upd(null, 'name', v)} />
        )}
      </main>

      {toast && (
        <div
          role="status"
          className={`fixed bottom-4 right-4 z-50 max-w-sm animate-fade rounded-xl px-4 py-3 text-sm font-medium text-white shadow-warm-lg ${
            toast.bad ? 'bg-red-700' : 'bg-brand-700 ring-1 ring-brand-300/50'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
