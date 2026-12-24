// Pure, transparent, rule-based calculation engine (no I/O - fully unit-testable).
import { PRICING } from './pricing';

const num = (v) => (v === '' || v === null || v === undefined ? NaN : Number(v));
const round = (x, d = 1) => Math.round(x * 10 ** d) / 10 ** d;
function range(obj, key, min, max, label, errs, opts = {}) {
  const v = num(obj?.[key]);
  if (!Number.isFinite(v)) errs.push(`${label} must be a number`);
  else if (v < min || v > max) errs.push(`${label} must be between ${min} and ${max}`);
  else if (opts.integer && !Number.isInteger(v)) errs.push(`${label} must be a whole number`);
}

/* ---------- 1. Cost calculator ---------- */
export function validateWorkload(w, P = PRICING) {
  const e = [];
  range(w, 'cpu', 0.25, 512, 'vCPU per instance', e);
  range(w, 'ram', 0.5, 4096, 'RAM (GB) per instance', e);
  range(w, 'instances', 1, 1000, 'Instances', e, { integer: true });
  range(w, 'storage', 0, 1e6, 'Storage (GB)', e);
  range(w, 'bandwidth', 0, 1e7, 'Bandwidth (GB/month)', e);
  range(w, 'hoursPerMonth', 1, 744, 'Hours per month', e);
  if (!P?.workloadFactors?.[w?.type]) e.push('Unknown workload type');
  return e;
}

export function compareCosts(w, commitment = 'ondemand', P = PRICING) {
  const errors = validateWorkload(w, P);
  if (!P?.commitment?.[commitment]) errors.push('Unknown commitment option');
  if (!Array.isArray(P?.providers) || P.providers.length === 0) errors.push('No pricing providers configured');
  if (errors.length) return { errors, results: [] };
  const f = P.workloadFactors[w.type];
  const disc = P.commitment[commitment].discount;
  const hrs = num(w.hoursPerMonth), n = num(w.instances);
  const results = P.providers.map((p) => {
    const instanceHourly = (num(w.cpu) * p.vcpuHour + num(w.ram) * p.ramGbHour) * f.compute * (1 - disc);
    const compute = instanceHourly * n * hrs;
    const storage = num(w.storage) * p.storageGbMonth * f.storage;
    const bandwidth = Math.max(0, num(w.bandwidth) - p.freeEgressGb) * p.egressGbRate;
    const monthly = compute + storage + bandwidth;
    return { id: p.id, name: p.name, color: p.color, instanceHourly, compute, storage, bandwidth, monthly, hourly: monthly / hrs, yearly: monthly * 12 };
  }).sort((a, b) => a.monthly - b.monthly);
  const cheapest = results[0], priciest = results[results.length - 1];
  const savingsMonthly = priciest.monthly - cheapest.monthly;
  return { errors: [], results, cheapest, priciest, savingsMonthly, savingsYearly: savingsMonthly * 12,
    savingsPct: priciest.monthly > 0 ? (savingsMonthly / priciest.monthly) * 100 : 0 };
}

/* ---------- 2. Auto scaling simulator ---------- */
export const PATTERNS = { daily: 'Daily cycle (peak 14:00)', spike: 'Sudden spike (19:00-20:00)', steady: 'Steady (base traffic)' };

export function validateScaling(s) {
  const e = [];
  range(s, 'baseTraffic', 0, 1e7, 'Base traffic (req/s)', e);
  range(s, 'peakTraffic', 0, 1e7, 'Peak traffic (req/s)', e);
  range(s, 'requestsPerInstance', 1, 1e6, 'Requests/s per instance', e);
  range(s, 'targetUtilization', 10, 100, 'Target utilization (%)', e);
  range(s, 'minInstances', 1, 1000, 'Minimum instances', e, { integer: true });
  range(s, 'maxInstances', 1, 1000, 'Maximum instances', e, { integer: true });
  range(s, 'slaTarget', 50, 100, 'SLA target (% requests served)', e);
  if (!PATTERNS[s?.pattern]) e.push('Unknown traffic pattern');
  if (!e.length) {
    if (num(s.peakTraffic) < num(s.baseTraffic)) e.push('Peak traffic must be at least base traffic');
    if (num(s.maxInstances) < num(s.minInstances)) e.push('Maximum instances must be at least minimum instances');
  }
  return e;
}

export function trafficProfile(s) {
  const b = num(s.baseTraffic), p = num(s.peakTraffic);
  return Array.from({ length: 24 }, (_, h) => {
    const k = s.pattern === 'steady' ? 0 : s.pattern === 'spike' ? (h >= 19 && h <= 20 ? 1 : 0.05)
      : (1 + Math.cos(((h - 14) / 24) * 2 * Math.PI)) / 2;
    return b + (p - b) * k;
  });
}

// Reactive scaling: capacity in hour h is sized from hour h-1 traffic (1h provisioning lag).
export function simulateScaling(s, instanceHourly = 0) {
  const errors = validateScaling(s);
  const hourlyPrice = num(instanceHourly);
  if (!Number.isFinite(hourlyPrice) || hourlyPrice < 0) errors.push('Instance hourly cost must be a non-negative number');
  if (errors.length) return { errors };
  const rpi = num(s.requestsPerInstance), eff = (rpi * num(s.targetUtilization)) / 100;
  const min = num(s.minInstances), max = num(s.maxInstances);
  const want = (t) => Math.min(max, Math.max(min, Math.ceil(t / eff)));
  const traffic = trafficProfile(s);
  const rows = traffic.map((t, h) => {
    const instances = want(traffic[(h + 23) % 24]);
    return { hour: h, label: `${String(h).padStart(2, '0')}:00`, traffic: round(t), required: Math.ceil(t / eff),
      instances, capacity: instances * rpi, breach: t > instances * rpi };
  });
  const events = [];
  for (let i = 1; i < rows.length; i++) if (rows[i].instances !== rows[i - 1].instances)
    events.push({ time: rows[i].label, from: rows[i - 1].instances, to: rows[i].instances,
      type: rows[i].instances > rows[i - 1].instances ? 'scale-out' : 'scale-in' });
  const total = traffic.reduce((a, t) => a + t, 0);
  const served = rows.reduce((a, r) => a + Math.min(r.traffic, r.capacity), 0);
  const servedPct = total > 0 ? (served / total) * 100 : 100;
  const dailyCost = rows.reduce((a, r) => a + r.instances, 0) * hourlyPrice;
  const monthlyCost = dailyCost * 30, staticMonthlyCost = max * 24 * 30 * hourlyPrice;
  const recommendedMax = Math.ceil(Math.max(...traffic) / eff);
  return { errors: [], rows, events, breachHours: rows.filter((r) => r.breach).length, servedPct, slaMet: servedPct >= num(s.slaTarget),
    dailyCost, monthlyCost, staticMonthlyCost, savingsPct: staticMonthlyCost > 0 ? ((staticMonthlyCost - monthlyCost) / staticMonthlyCost) * 100 : 0,
    peakInstances: Math.max(...rows.map((r) => r.instances)), recommendedMax, maxTooLow: recommendedMax > max };
}

/* ---------- 3 & 4. Rule-based advisors (weighted scoring, fully explainable) ---------- */
// Each rating is 1-5. It is normalised to -1..+1 ((v-3)/2) and multiplied by the weight below.
export const SERVICE_FACTORS = { control: 'Need for control', ops: 'Team operations capacity', scalability: 'Scalability need', budget: 'Budget flexibility', speed: 'Speed to market' };
export const SERVICE_WEIGHTS = {
  IaaS: { control: 2, ops: 1.5, scalability: 0.5, budget: 0.5, speed: -1.5 },
  PaaS: { control: 0, ops: -0.5, scalability: 1.5, budget: 0, speed: 0.5 },
  SaaS: { control: -2, ops: -1.5, scalability: 0.5, budget: -0.5, speed: 1.5 },
};
export const SERVICE_INFO = {
  IaaS: 'You rent virtual machines, storage and networks and manage OS and runtime yourself. Maximum control, most maintenance.',
  PaaS: 'The provider runs OS, runtime and scaling; you deploy code. Balanced control and low maintenance.',
  SaaS: 'Ready-made software used as a service. Fastest to adopt, least control and customization.',
};
export const DEPLOY_FACTORS = { privacy: 'Data privacy need', compliance: 'Compliance burden', costSensitivity: 'Cost sensitivity', scalability: 'Scalability need', community: 'Shared-sector collaboration' };
export const DEPLOY_WEIGHTS = {
  Public: { privacy: -1.5, compliance: -1, costSensitivity: 1.5, scalability: 1.5, community: -0.3 },
  Private: { privacy: 2, compliance: 1.5, costSensitivity: -1.5, scalability: -0.5, community: -0.3 },
  Hybrid: { privacy: 0.8, compliance: 0.8, costSensitivity: 0, scalability: 1, community: 0 },
  Community: { privacy: 0.5, compliance: 1, costSensitivity: 0.3, scalability: -0.3, community: 2.5 },
};
export const DEPLOY_INFO = {
  Public: 'Shared provider infrastructure over the internet. Lowest cost and near-unlimited scale; least isolation.',
  Private: 'Infrastructure dedicated to one organisation. Strongest privacy and control; highest cost, limited elasticity.',
  Hybrid: 'Sensitive workloads stay private while bursty workloads use public cloud. Flexible but more complex.',
  Community: 'Infrastructure shared by organisations with common needs (e.g. universities, hospitals, government).',
};

export function scoreModels(weights, factors, inputs) {
  const errors = Object.keys(factors).filter((k) => !(num(inputs?.[k]) >= 1 && num(inputs?.[k]) <= 5)).map((k) => `${factors[k]} must be rated 1-5`);
  if (errors.length) return { errors, ranking: [] };
  const scored = Object.entries(weights).map(([model, w]) => {
    const parts = Object.keys(w).map((f) => ({ factor: f, value: ((num(inputs[f]) - 3) / 2) * w[f] }));
    return { model, score: parts.reduce((a, p) => a + p.value, 0), parts };
  });
  const min = Math.min(...scored.map((s) => s.score));
  const sum = scored.reduce((a, s) => a + (s.score - min + 1), 0);
  const ranking = scored.map((s) => {
    const top = [...s.parts].sort((a, b) => Math.abs(b.value) - Math.abs(a.value)).filter((p) => Math.abs(p.value) > 0.05).slice(0, 3);
    return { ...s, share: ((s.score - min + 1) / sum) * 100,
      reasons: top.map((p) => `${factors[p.factor]} (${num(inputs[p.factor])}/5) ${p.value > 0 ? 'favours' : 'counts against'} this option (${p.value > 0 ? '+' : ''}${round(p.value, 2)})`) };
  }).sort((a, b) => b.score - a.score);
  return { errors: [], ranking, best: ranking[0] };
}
export const adviseService = (i) => scoreModels(SERVICE_WEIGHTS, SERVICE_FACTORS, i);
export const adviseDeployment = (i) => scoreModels(DEPLOY_WEIGHTS, DEPLOY_FACTORS, i);

/* ---------- Scenario validation (shared by UI and API) ---------- */
export function validateScenario(sc) {
  const e = [];
  const name = typeof sc?.name === 'string' ? sc.name.trim() : '';
  if (!name || name.length > 80) e.push('Scenario name must be 1-80 characters');
  const d = sc?.data;
  if (!d || typeof d !== 'object') return [...e, 'Scenario data is missing'];
  if (!PRICING.commitment[d.commitment]) e.push('Unknown commitment option');
  return [...e, ...validateWorkload(d.workload), ...validateScaling(d.scaling),
    ...adviseService(d.service).errors, ...adviseDeployment(d.deploy).errors];
}
