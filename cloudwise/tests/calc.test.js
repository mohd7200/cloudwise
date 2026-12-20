import { compareCosts, simulateScaling, trafficProfile, adviseService, adviseDeployment, validateScenario, validateWorkload } from '../lib/calc';
import { DEFAULT_DATA, SAMPLES } from '../lib/samples';

const W = DEFAULT_DATA.workload, S = DEFAULT_DATA.scaling;

describe('compareCosts', () => {
  test('returns providers sorted cheapest first with consistent totals', () => {
    const r = compareCosts(W);
    expect(r.errors).toEqual([]);
    for (let i = 1; i < r.results.length; i++) expect(r.results[i].monthly).toBeGreaterThanOrEqual(r.results[i - 1].monthly);
    expect(r.results[0].yearly).toBeCloseTo(r.results[0].monthly * 12);
    expect(r.results[0].monthly).toBeCloseTo(r.results[0].compute + r.results[0].storage + r.results[0].bandwidth);
  });
  test('savings equal priciest minus cheapest', () => {
    const r = compareCosts(W);
    expect(r.savingsMonthly).toBeCloseTo(r.priciest.monthly - r.cheapest.monthly);
    expect(r.savingsPct).toBeGreaterThan(0);
  });
  test('reserved pricing lowers compute cost', () => {
    expect(compareCosts(W, 'reserved').cheapest.compute).toBeLessThan(compareCosts(W, 'ondemand').cheapest.compute);
  });
  test('free egress allowance means zero bandwidth cost', () => {
    expect(compareCosts({ ...W, bandwidth: 50 }).results.every((p) => p.bandwidth === 0)).toBe(true);
  });
  test('rejects invalid input', () => {
    expect(compareCosts({ ...W, cpu: -1 }).errors.length).toBeGreaterThan(0);
    expect(compareCosts({ ...W, ram: '' }).results).toEqual([]);
    expect(validateWorkload({ ...W, type: 'nope' })).toContain('Unknown workload type');
  });
});

describe('simulateScaling', () => {
  test('respects min and max limits', () => {
    const r = simulateScaling(S, 0.1);
    r.rows.forEach((x) => { expect(x.instances).toBeGreaterThanOrEqual(S.minInstances); expect(x.instances).toBeLessThanOrEqual(S.maxInstances); });
  });
  test('steady traffic produces no scaling events or breaches', () => {
    const r = simulateScaling({ ...S, pattern: 'steady' }, 0.1);
    expect(r.events).toHaveLength(0); expect(r.breachHours).toBe(0); expect(r.slaMet).toBe(true);
  });
  test('low max instances causes SLA breach and a warning', () => {
    const r = simulateScaling({ ...S, maxInstances: 2, minInstances: 1 }, 0.1);
    expect(r.breachHours).toBeGreaterThan(0); expect(r.maxTooLow).toBe(true); expect(r.slaMet).toBe(false);
  });
  test('spike pattern causes lagged breach and autoscaling is cheaper than static max', () => {
    const r = simulateScaling({ ...S, pattern: 'spike', peakTraffic: 800, maxInstances: 30 }, 0.1);
    expect(r.breachHours).toBeGreaterThan(0); expect(r.monthlyCost).toBeLessThan(r.staticMonthlyCost);
  });
  test('traffic profile stays between base and peak', () => {
    trafficProfile(S).forEach((t) => { expect(t).toBeGreaterThanOrEqual(S.baseTraffic - 1e-9); expect(t).toBeLessThanOrEqual(S.peakTraffic + 1e-9); });
  });
  test('validates inputs', () => {
    expect(simulateScaling({ ...S, peakTraffic: 1 }).errors.length).toBeGreaterThan(0);
    expect(simulateScaling({ ...S, maxInstances: 0 }).errors.length).toBeGreaterThan(0);
  });
});

describe('advisors', () => {
  test('high control and ops capacity favours IaaS; low favours SaaS', () => {
    expect(adviseService({ control: 5, ops: 5, scalability: 3, budget: 3, speed: 1 }).best.model).toBe('IaaS');
    expect(adviseService({ control: 1, ops: 1, scalability: 3, budget: 3, speed: 5 }).best.model).toBe('SaaS');
    expect(adviseService({ control: 3, ops: 2, scalability: 5, budget: 3, speed: 4 }).best.model).toBe('PaaS');
  });
  test('deployment rules', () => {
    expect(adviseDeployment({ privacy: 5, compliance: 5, costSensitivity: 1, scalability: 1, community: 1 }).best.model).toBe('Private');
    expect(adviseDeployment({ privacy: 1, compliance: 1, costSensitivity: 5, scalability: 5, community: 1 }).best.model).toBe('Public');
    expect(adviseDeployment({ privacy: 3, compliance: 3, costSensitivity: 3, scalability: 5, community: 1 }).best.model).toBe('Hybrid');
    expect(adviseDeployment({ privacy: 4, compliance: 4, costSensitivity: 3, scalability: 2, community: 5 }).best.model).toBe('Community');
  });
  test('shares sum to 100 and reasons are explained', () => {
    const r = adviseService(DEFAULT_DATA.service);
    expect(r.ranking.reduce((a, x) => a + x.share, 0)).toBeCloseTo(100);
    expect(r.best.reasons.length).toBeGreaterThan(0);
  });
  test('out of range ratings are rejected', () => { expect(adviseService({ ...DEFAULT_DATA.service, control: 9 }).errors.length).toBe(1); });
});

describe('validateScenario', () => {
  test('all samples are valid', () => { SAMPLES.forEach(({ name, ...data }) => expect(validateScenario({ name, data })).toEqual([])); });
  test('rejects empty names and missing data', () => {
    expect(validateScenario({ name: ' ', data: DEFAULT_DATA }).length).toBeGreaterThan(0);
    expect(validateScenario({ name: 'x' }).length).toBeGreaterThan(0);
  });
});
