'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { adviseDeployment, adviseService, compareCosts, simulateScaling } from '../lib/calc';
import { DEFAULT_SCENARIO } from '../lib/samples';
import { CostSection, Dashboard, DeploySection, ScalingSection, ScenariosSection, ServiceSection } from '../components/Sections';

const NAV = [['dashboard', 'Dashboard'], ['cost', 'Cost Calculator'], ['scaling', 'Auto Scaling'], ['service', 'Service Model'], ['deploy', 'Deployment'], ['scenarios', 'Scenarios']];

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
  const [dark, setDark] = useState(false);
  const [saved, setSaved] = useState({ items: [], loading: true, error: null });
  const [currentId, setCurrentId] = useState(null);
  const [toast, setToast] = useState(null);
  const [busy, setBusy] = useState(false);
  const say = (msg, bad) => { setToast({ msg, bad }); setTimeout(() => setToast(null), 3500); };

  const applyTheme = (d) => { document.documentElement.classList.toggle('dark', d); try { localStorage.setItem('cloudwise-theme', d ? 'dark' : 'light'); } catch {} };
  const toggleTheme = () => { setDark((d) => { applyTheme(!d); return !d; }); };

  const refresh = useCallback(async () => {
    try { const j = await api('/api/scenarios'); setSaved({ items: j.items, loading: false, error: null }); }
    catch (e) { setSaved({ items: [], loading: false, error: e.message }); }
  }, []);
  const load = useCallback(async (id, silent) => {
    try {
      const j = await api(`/api/scenarios/${id}`);
      setSc({ ...clone(DEFAULT_SCENARIO), ...j.data, name: j.name }); setCurrentId(j.id);
      window.history.replaceState(null, '', `/?s=${j.id}`); if (!silent) say(`Loaded "${j.name}"`);
    } catch (e) { say(e.message, true); }
  }, []);

  useEffect(() => {
    let d = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    try { const t = localStorage.getItem('cloudwise-theme'); if (t) d = t === 'dark'; } catch {}
    setDark(d); document.documentElement.classList.toggle('dark', d);
    refresh();
    const id = new URLSearchParams(window.location.search).get('s');
    if (id) { load(id, true).then(() => setSection('dashboard')); }
  }, [refresh, load]);

  const upd = (group, key, val) => setSc((p) => (group ? { ...p, [group]: { ...p[group], [key]: val } } : { ...p, [key]: val }));
  const { name, ...data } = sc;

  const actions = {
    save: async (asNew) => {
      setBusy(true);
      try {
        const body = JSON.stringify({ name, data });
        const j = currentId && !asNew ? await api(`/api/scenarios/${currentId}`, { method: 'PUT', body }) : await api('/api/scenarios', { method: 'POST', body });
        setCurrentId(j.id); window.history.replaceState(null, '', `/?s=${j.id}`); say(currentId && !asNew ? 'Scenario updated' : 'Scenario saved'); refresh();
      } catch (e) { say(e.message, true); } finally { setBusy(false); }
    },
    load,
    remove: async (id) => {
      try { await api(`/api/scenarios/${id}`, { method: 'DELETE' }); if (id === currentId) { setCurrentId(null); window.history.replaceState(null, '', '/'); } say('Scenario deleted'); refresh(); }
      catch (e) { say(e.message, true); }
    },
    share: async (id) => {
      const url = `${window.location.origin}/?s=${id}`;
      try { await navigator.clipboard.writeText(url); say('Share link copied'); } catch { window.prompt('Copy this share link', url); }
    },
    sample: (s) => { setSc(clone(s)); setCurrentId(null); window.history.replaceState(null, '', '/'); say(`Loaded sample "${s.name}"`); },
  };

  const cost = useMemo(() => compareCosts(sc.workload, sc.commitment), [sc.workload, sc.commitment]);
  const sim = useMemo(() => simulateScaling(sc.scaling, cost.cheapest?.instanceHourly ?? 0), [sc.scaling, cost]);
  const service = useMemo(() => adviseService(sc.service), [sc.service]);
  const deploy = useMemo(() => adviseDeployment(sc.deploy), [sc.deploy]);
  const go = (id) => { setSection(id); setMenu(false); };
  const title = NAV.find(([id]) => id === section)[1];

  return (
    <div className="min-h-screen lg:pl-60">
      {menu && <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setMenu(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 w-60 border-r border-slate-200 bg-white p-4 transition-transform dark:border-white/10 dark:bg-night-800 lg:translate-x-0 ${menu ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-6 flex items-center gap-2"><div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 text-lg text-white">C</div><div><p className="font-bold leading-none">CloudWise</p><p className="text-xs text-slate-500">Cost and scaling advisor</p></div></div>
        <nav className="space-y-1" aria-label="Main">{NAV.map(([id, label]) => (
          <button key={id} onClick={() => go(id)} aria-current={section === id ? 'page' : undefined} className={`w-full rounded-lg px-3 py-2 text-left text-sm transition ${section === id ? 'bg-gradient-to-r from-blue-500/15 to-purple-500/15 font-semibold text-brand-600 dark:text-brand-400' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5'}`}>{label}</button>))}</nav>
      </aside>
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200 bg-white/80 px-4 py-3 backdrop-blur dark:border-white/10 dark:bg-night-900/80">
        <button className="btn-ghost lg:hidden" aria-label="Open menu" onClick={() => setMenu(true)}>Menu</button>
        <div className="min-w-0 flex-1"><h1 className="truncate text-lg font-semibold">{title}</h1><p className="truncate text-xs text-slate-500">{sc.name}{currentId ? ' (saved)' : ''}</p></div>
        <button className="btn-ghost" onClick={toggleTheme} aria-label="Toggle dark mode">{dark ? 'Light mode' : 'Dark mode'}</button>
      </header>
      <main key={section} className="mx-auto max-w-7xl animate-fade p-4 lg:p-6">
        {section === 'dashboard' && <Dashboard {...{ sc, cost, sim, service, deploy, go }} />}
        {section === 'cost' && <CostSection {...{ sc, upd, cost }} />}
        {section === 'scaling' && <ScalingSection {...{ sc, upd, sim, cost }} />}
        {section === 'service' && <ServiceSection {...{ sc, upd, service }} />}
        {section === 'deploy' && <DeploySection {...{ sc, upd, deploy }} />}
        {section === 'scenarios' && <ScenariosSection {...{ sc, saved, currentId, busy, actions }} setName={(v) => upd(null, 'name', v)} />}
      </main>
      {toast && <div role="status" className={`fixed bottom-4 right-4 z-50 max-w-sm animate-fade rounded-lg px-4 py-3 text-sm text-white shadow-lg ${toast.bad ? 'bg-red-600' : 'bg-emerald-600'}`}>{toast.msg}</div>}
    </div>
  );
}
