'use client';
import { useState } from 'react';
import { PRICING } from '../lib/pricing';
import { PATTERNS, SERVICE_FACTORS, SERVICE_INFO, DEPLOY_FACTORS, DEPLOY_INFO } from '../lib/calc';
import { SAMPLES } from '../lib/samples';
import { Card, Errors, Kpi, Note, Num, Rating, Sel, pct, usd } from './ui';
import { CostChart, ScaleChart } from './Charts';

const EST = 'All costs are estimates from illustrative list prices (editable in lib/pricing.js), not provider quotes. Taxes, support plans and discounts are excluded.';

export function Dashboard({ sc, cost, sim, service, deploy, go }) {
  const bad = cost.errors.length || sim.errors.length || service.errors.length || deploy.errors.length;
  if (bad) return <div className="space-y-3"><Errors list={[...cost.errors, ...sim.errors, ...service.errors, ...deploy.errors]} /><button className="btn-ghost" onClick={() => go('cost')}>Open the inputs</button></div>;
  const c = cost.cheapest;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-6">
        <Kpi label="Cheapest provider" value={c.name} sub={`${usd(c.monthly)}/month`} />
        <Kpi label="Monthly savings" value={pct(cost.savingsPct)} sub={`${usd(cost.savingsMonthly)} vs ${cost.priciest.name}`} tone="text-emerald-500" />
        <Kpi label="Yearly savings" value={usd(cost.savingsYearly, 0)} tone="text-emerald-500" />
        <Kpi label="Auto-scaled cost" value={usd(sim.monthlyCost, 0)} sub={`${pct(sim.savingsPct, 0)} below fixed max`} tone="text-purple-500" />
        <Kpi label="Requests served" value={pct(sim.servedPct, 2)} sub={sim.slaMet ? 'SLA met' : `SLA target ${sc.scaling.slaTarget}% missed`} tone={sim.slaMet ? 'text-emerald-500' : 'text-red-500'} />
        <Kpi label="Peak instances" value={sim.peakInstances} sub={`${sim.breachHours} breach hour(s)/day`} tone={sim.breachHours ? 'text-amber-500' : 'text-blue-500'} />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card title="Monthly cost by provider" subtitle="Stacked by compute, storage and bandwidth (estimated)"><CostChart results={cost.results} /></Card>
        <Card title="24-hour traffic and scaling" subtitle="Reactive scaling with one-hour provisioning lag"><ScaleChart rows={sim.rows} /></Card>
      </div>
      <Card title="Recommendation summary">
        <ul className="space-y-2 text-sm">
          <li><b>Provider:</b> {c.name} is cheapest at {usd(c.monthly)}/month ({usd(c.yearly, 0)}/year), saving {pct(cost.savingsPct)} against {cost.priciest.name}.</li>
          <li><b>Service model:</b> {service.best.model} ({pct(service.best.share, 0)} fit). {service.best.reasons[0] ?? ''}.</li>
          <li><b>Deployment:</b> {deploy.best.model} cloud ({pct(deploy.best.share, 0)} fit). {deploy.best.reasons[0] ?? ''}.</li>
          <li><b>Scaling:</b> {sim.maxTooLow ? `Your maximum of ${sc.scaling.maxInstances} instances is too low - raise it to at least ${sim.recommendedMax} to cover peak traffic.` : sim.breachHours ? `Capacity lags sudden growth in ${sim.breachHours} hour(s). Raise the minimum instances or lower the target utilization.` : 'Capacity keeps up with traffic across the day.'}</li>
        </ul>
        <div className="mt-3"><Note>{EST}</Note></div>
      </Card>
    </div>
  );
}

export function CostSection({ sc, upd, cost }) {
  const w = sc.workload;
  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <Card title="Workload requirements" className="xl:col-span-1">
        <div className="grid grid-cols-2 gap-3">
          <Sel label="Workload type" value={w.type} onChange={(v) => upd('workload', 'type', v)} options={Object.entries(PRICING.workloadFactors).map(([k, f]) => [k, f.label])} />
          <Sel label="Pricing model" value={sc.commitment} onChange={(v) => upd(null, 'commitment', v)} options={Object.entries(PRICING.commitment).map(([k, f]) => [k, `${f.label}${f.discount ? ` (-${f.discount * 100}% compute)` : ''}`])} />
          <Num label="vCPU / instance" value={w.cpu} min={0.25} step={0.25} onChange={(v) => upd('workload', 'cpu', v)} />
          <Num label="RAM / instance" unit="GB" value={w.ram} min={0.5} step={0.5} onChange={(v) => upd('workload', 'ram', v)} />
          <Num label="Instances" value={w.instances} min={1} onChange={(v) => upd('workload', 'instances', v)} />
          <Num label="Hours / month" value={w.hoursPerMonth} min={1} max={744} onChange={(v) => upd('workload', 'hoursPerMonth', v)} />
          <Num label="Storage" unit="GB" value={w.storage} min={0} onChange={(v) => upd('workload', 'storage', v)} />
          <Num label="Bandwidth out" unit="GB/mo" value={w.bandwidth} min={0} onChange={(v) => upd('workload', 'bandwidth', v)} />
        </div>
      </Card>
      <div className="space-y-4 xl:col-span-2">
        <Errors list={cost.errors} />
        {!cost.errors.length && (<>
          <Card title="Provider comparison" subtitle={`Cheapest: ${cost.cheapest.name} - saves ${usd(cost.savingsMonthly)}/month (${pct(cost.savingsPct)}) vs ${cost.priciest.name}`}>
            <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr><th className="th">Provider</th><th className="th">Hourly*</th><th className="th">Monthly</th><th className="th">Yearly</th><th className="th">Compute</th><th className="th">Storage</th><th className="th">Bandwidth</th></tr></thead>
              <tbody>{cost.results.map((r, i) => (<tr key={r.id} className="border-t border-slate-200 dark:border-white/10"><td className="td font-medium"><span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: r.color }} />{r.name}{i === 0 && <span className="ml-2 rounded bg-emerald-500/15 px-1.5 py-0.5 text-xs text-emerald-600 dark:text-emerald-300">cheapest</span>}</td>
                <td className="td">{usd(r.hourly, 3)}</td><td className="td font-semibold">{usd(r.monthly)}</td><td className="td">{usd(r.yearly, 0)}</td><td className="td">{usd(r.compute)}</td><td className="td">{usd(r.storage)}</td><td className="td">{usd(r.bandwidth)}</td></tr>))}</tbody></table></div>
            <p className="mt-2 text-xs text-slate-500">*Effective hourly = monthly total / hours per month.</p>
          </Card>
          <Card title="Cost breakdown"><CostChart results={cost.results} /></Card>
        </>)}
        <Note>{EST}</Note>
      </div>
    </div>
  );
}

export function ScalingSection({ sc, upd, sim, cost }) {
  const s = sc.scaling, k = (key) => (v) => upd('scaling', key, v);
  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <Card title="Traffic and scaling policy">
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2"><Sel label="Traffic pattern" value={s.pattern} onChange={k('pattern')} options={Object.entries(PATTERNS)} /></div>
          <Num label="Base traffic" unit="req/s" value={s.baseTraffic} min={0} onChange={k('baseTraffic')} />
          <Num label="Peak traffic" unit="req/s" value={s.peakTraffic} min={0} onChange={k('peakTraffic')} />
          <Num label="Capacity / instance" unit="req/s" value={s.requestsPerInstance} min={1} onChange={k('requestsPerInstance')} />
          <Num label="Target utilization" unit="%" value={s.targetUtilization} min={10} max={100} onChange={k('targetUtilization')} />
          <Num label="Min instances" value={s.minInstances} min={1} onChange={k('minInstances')} />
          <Num label="Max instances" value={s.maxInstances} min={1} onChange={k('maxInstances')} />
          <div className="col-span-2"><Num label="SLA target (requests served)" unit="%" value={s.slaTarget} min={50} max={100} step={0.1} onChange={k('slaTarget')} /></div>
        </div>
        <p className="mt-3 text-xs text-slate-500">Instance price comes from the cheapest provider for your workload (instance size set in Cost Calculator).</p>
      </Card>
      <div className="space-y-4 xl:col-span-2">
        <Errors list={sim.errors} />
        {!sim.errors.length && (<>
          {sim.maxTooLow && <Note>Maximum instances ({s.maxInstances}) cannot cover peak traffic. You need at least {sim.recommendedMax}.</Note>}
          {cost.errors.length > 0 && <Note>Workload inputs are invalid, so costs show as $0. Fix them in Cost Calculator.</Note>}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi label="Daily cost" value={usd(sim.dailyCost)} /><Kpi label="Monthly cost (30d)" value={usd(sim.monthlyCost, 0)} sub={`Fixed at max: ${usd(sim.staticMonthlyCost, 0)}`} tone="text-purple-500" />
            <Kpi label="Requests served" value={pct(sim.servedPct, 2)} sub={sim.slaMet ? 'SLA met' : 'SLA breached'} tone={sim.slaMet ? 'text-emerald-500' : 'text-red-500'} /><Kpi label="Breach hours" value={sim.breachHours} sub={`${sim.events.length} scaling events`} tone={sim.breachHours ? 'text-amber-500' : 'text-emerald-500'} />
          </div>
          <Card title="Traffic vs capacity"><ScaleChart rows={sim.rows} /></Card>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Scaling events">{sim.events.length ? <ul className="space-y-1 text-sm">{sim.events.map((e) => <li key={e.time}><b>{e.time}</b> <span className={e.type === 'scale-out' ? 'text-blue-500' : 'text-purple-500'}>{e.type}</span>: {e.from} to {e.to} instances</li>)}</ul> : <p className="text-sm text-slate-500">No scaling events - traffic stays within the current instance count.</p>}</Card>
            <Card title="SLA breaches">{sim.breachHours ? <ul className="space-y-1 text-sm">{sim.rows.filter((r) => r.breach).map((r) => <li key={r.label}><b>{r.label}</b> traffic {r.traffic} req/s exceeds capacity {r.capacity} req/s</li>)}</ul> : <p className="text-sm text-slate-500">No hour exceeds capacity.</p>}</Card>
          </div>
        </>)}
      </div>
    </div>
  );
}

function Advice({ result, info, title }) {
  if (result.errors.length) return <Errors list={result.errors} />;
  return (
    <div className="space-y-3">
      {result.ranking.map((r, i) => (
        <Card key={r.model} className={i === 0 ? 'ring-2 ring-brand-500/60' : ''}>
          <div className="flex items-center justify-between"><h3 className="text-lg font-semibold">{r.model}{i === 0 && <span className="ml-2 rounded bg-brand-500 px-2 py-0.5 text-xs text-white">Recommended</span>}</h3><b className="text-brand-500">{pct(r.share, 0)} fit</b></div>
          <div className="my-2 h-2 overflow-hidden rounded bg-slate-200 dark:bg-white/10"><div className="h-full bg-gradient-to-r from-blue-500 to-purple-600 transition-all duration-500" style={{ width: `${r.share}%` }} /></div>
          <p className="text-sm text-slate-600 dark:text-slate-300">{info[r.model]}</p>
          <p className="mt-2 text-xs font-medium text-slate-500">Why (rule-based scoring):</p>
          <ul className="list-disc pl-5 text-sm">{r.reasons.length ? r.reasons.map((x) => <li key={x}>{x}</li>) : <li>All your answers are neutral, so no factor strongly decides this.</li>}</ul>
        </Card>))}
    </div>
  );
}

export function ServiceSection({ sc, upd, service }) {
  const v = sc.service, k = (key) => (x) => upd('service', key, x);
  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <Card title="Your requirements" subtitle="Rate each factor 1-5"><div className="space-y-4">
        <Rating label={SERVICE_FACTORS.control} value={v.control} onChange={k('control')} low="Don't care" high="Full control" />
        <Rating label={SERVICE_FACTORS.ops} value={v.ops} onChange={k('ops')} low="No ops staff" high="Strong ops team" />
        <Rating label={SERVICE_FACTORS.scalability} value={v.scalability} onChange={k('scalability')} />
        <Rating label={SERVICE_FACTORS.budget} value={v.budget} onChange={k('budget')} low="Tight" high="Flexible" />
        <Rating label={SERVICE_FACTORS.speed} value={v.speed} onChange={k('speed')} low="Not urgent" high="Launch ASAP" /></div></Card>
      <div className="xl:col-span-2"><Advice result={service} info={SERVICE_INFO} /></div>
    </div>
  );
}

export function DeploySection({ sc, upd, deploy }) {
  const v = sc.deploy, k = (key) => (x) => upd('deploy', key, x);
  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <Card title="Your requirements" subtitle="Rate each factor 1-5"><div className="space-y-4">
        <Rating label={DEPLOY_FACTORS.privacy} value={v.privacy} onChange={k('privacy')} />
        <Rating label={DEPLOY_FACTORS.compliance} value={v.compliance} onChange={k('compliance')} low="None" high="Strict (HIPAA, GDPR...)" />
        <Rating label={DEPLOY_FACTORS.costSensitivity} value={v.costSensitivity} onChange={k('costSensitivity')} low="Relaxed" high="Very tight" />
        <Rating label={DEPLOY_FACTORS.scalability} value={v.scalability} onChange={k('scalability')} />
        <Rating label={DEPLOY_FACTORS.community} value={v.community} onChange={k('community')} low="Single org" high="Consortium" /></div></Card>
      <div className="xl:col-span-2"><Advice result={deploy} info={DEPLOY_INFO} /></div>
    </div>
  );
}

export function ScenariosSection({ sc, setName, saved, currentId, busy, actions }) {
  const [confirm, setConfirm] = useState(null);
  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <div className="space-y-4">
        <Card title="Current scenario" subtitle={currentId ? 'Loaded from the database - Update overwrites it' : 'Not saved yet'}>
          <label className="block text-sm"><span>Name</span><input className="input mt-1" maxLength={80} value={sc.name} onChange={(e) => setName(e.target.value)} /></label>
          <div className="mt-3 flex flex-wrap gap-2">
            {currentId && <button className="btn-primary" disabled={busy} onClick={() => actions.save(false)}>Update</button>}
            <button className={currentId ? 'btn-ghost' : 'btn-primary'} disabled={busy} onClick={() => actions.save(true)}>{currentId ? 'Save as new' : 'Save scenario'}</button>
            {currentId && <button className="btn-ghost" onClick={() => actions.share(currentId)}>Copy share link</button>}
          </div>
        </Card>
        <Card title="Sample scenarios" subtitle="Load into the editor, then save if you like">
          <div className="flex flex-col gap-2">{SAMPLES.map((s) => <button key={s.name} className="btn-ghost justify-start" onClick={() => actions.sample(s)}>{s.name}</button>)}</div>
        </Card>
      </div>
      <Card title="Saved scenarios" className="xl:col-span-2">
        {saved.error && <Errors list={[saved.error]} />}
        {saved.loading ? <p className="text-sm text-slate-500">Loading scenarios...</p> : !saved.items.length && !saved.error ? <p className="text-sm text-slate-500">Nothing saved yet. Name the current scenario and press Save scenario.</p> : (
          <ul className="divide-y divide-slate-200 dark:divide-white/10">{saved.items.map((it) => (
            <li key={it.id} className={`flex flex-wrap items-center justify-between gap-2 py-2 ${it.id === currentId ? 'font-semibold' : ''}`}>
              <div><p>{it.name}</p><p className="text-xs font-normal text-slate-500">Updated {new Date(it.updated_at).toLocaleString()}</p></div>
              <div className="flex gap-2"><button className="btn-ghost" onClick={() => actions.load(it.id)}>Load</button><button className="btn-ghost" onClick={() => actions.share(it.id)}>Share</button>
                {confirm === it.id ? <button className="btn bg-red-600 text-white" onClick={() => { setConfirm(null); actions.remove(it.id); }}>Confirm delete</button> : <button className="btn-ghost text-red-500" onClick={() => setConfirm(it.id)}>Delete</button>}</div>
            </li>))}</ul>)}
      </Card>
    </div>
  );
}
