import { compareCosts, simulateScaling, trafficProfile, adviseService, adviseDeployment, validateScenario, validateWorkload } from '../lib/calc';
import { PRICING } from '../lib/pricing';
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
  test('reserved and spot pricing lower compute cost progressively', () => {
    const ondemand = compareCosts(W, 'ondemand').cheapest.compute;
    const reserved = compareCosts(W, 'reserved').cheapest.compute;
    const spot = compareCosts(W, 'spot').cheapest.compute;
    expect(reserved).toBeLessThan(ondemand);
    expect(spot).toBeLessThan(reserved);
  });
  test('supports every configured workload type', () => {
    Object.keys(PRICING.workloadFactors).forEach((type) => {
      const r = compareCosts({ ...W, type });
      expect(r.errors).toEqual([]);
      expect(r.results).toHaveLength(PRICING.providers.length);
    });
  });
  test('free egress allowance means zero bandwidth cost including exact boundary', () => {
    expect(compareCosts({ ...W, bandwidth: 50 }).results.every((p) => p.bandwidth === 0)).toBe(true);
    const aws = compareCosts({ ...W, bandwidth: 100 }).results.find((p) => p.id === 'aws');
    expect(aws.bandwidth).toBe(0);
    const awsOver = compareCosts({ ...W, bandwidth: 110 }).results.find((p) => p.id === 'aws');
    expect(awsOver.bandwidth).toBeCloseTo(10 * 0.09);
  });
  test('zero storage results in zero storage cost', () => {
    const r = compareCosts({ ...W, storage: 0 });
    expect(r.errors).toEqual([]);
    expect(r.results.every((p) => p.storage === 0)).toBe(true);
  });
  test('rejects invalid input, fractional instances, and unknown commitment', () => {
    expect(compareCosts({ ...W, cpu: -1 }).errors.length).toBeGreaterThan(0);
    expect(compareCosts({ ...W, ram: '' }).results).toEqual([]);
    expect(validateWorkload({ ...W, type: 'nope' })).toContain('Unknown workload type');
    expect(validateWorkload({ ...W, instances: 2.5 })).toContain('Instances must be a whole number');
    expect(compareCosts(W, 'invalid-tier').errors).toContain('Unknown commitment option');
    expect(compareCosts(W, 'ondemand', { ...PRICING, providers: [] }).errors).toContain('No pricing providers configured');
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
  test('zero traffic serves 100% of requests without breaches', () => {
    const r = simulateScaling({ ...S, baseTraffic: 0, peakTraffic: 0 }, 0.1);
    expect(r.errors).toEqual([]);
    expect(r.servedPct).toBe(100);
    expect(r.breachHours).toBe(0);
  });
  test('equal min and max keeps fleet size fixed', () => {
    const r = simulateScaling({ ...S, minInstances: 4, maxInstances: 4 }, 0.1);
    expect(r.errors).toEqual([]);
    expect(r.events).toHaveLength(0);
    expect(r.rows.every((x) => x.instances === 4)).toBe(true);
    expect(r.monthlyCost).toBeCloseTo(r.staticMonthlyCost);
  });
  test('daily cycle peaks at 14:00', () => {
    const profile = trafficProfile({ ...S, pattern: 'daily' });
    expect(profile).toHaveLength(24);
    expect(profile[14]).toBeCloseTo(S.peakTraffic);
    expect(profile[2]).toBeCloseTo(S.baseTraffic);
  });
  test('low max instances causes SLA breach and a warning', () => {
    const r = simulateScaling({ ...S, maxInstances: 2, minInstances: 1 }, 0.1);
    expect(r.breachHours).toBeGreaterThan(0); expect(r.maxTooLow).toBe(true); expect(r.slaMet).toBe(false);
  });
  test('spike pattern causes lagged breach and autoscaling is cheaper than static max', () => {
    const r = simulateScaling({ ...S, pattern: 'spike', peakTraffic: 800, maxInstances: 30 }, 0.1);
    expect(r.breachHours).toBeGreaterThan(0); expect(r.monthlyCost).toBeLessThan(r.staticMonthlyCost);
    expect(r.events.some((e) => e.type === 'scale-out')).toBe(true);
    expect(r.events.some((e) => e.type === 'scale-in')).toBe(true);
  });
  test('traffic profile stays between base and peak', () => {
    trafficProfile(S).forEach((t) => { expect(t).toBeGreaterThanOrEqual(S.baseTraffic - 1e-9); expect(t).toBeLessThanOrEqual(S.peakTraffic + 1e-9); });
  });
  test('validates inputs including fractional bounds and negative hourly cost', () => {
    expect(simulateScaling({ ...S, peakTraffic: 1 }).errors.length).toBeGreaterThan(0);
    expect(simulateScaling({ ...S, maxInstances: 0 }).errors.length).toBeGreaterThan(0);
    expect(simulateScaling({ ...S, minInstances: 1.5 }).errors).toContain('Minimum instances must be a whole number');
    expect(simulateScaling({ ...S, maxInstances: 5.5 }).errors).toContain('Maximum instances must be a whole number');
    expect(simulateScaling(S, -0.2).errors).toContain('Instance hourly cost must be a non-negative number');
    expect(simulateScaling(S, Number.NaN).errors).toContain('Instance hourly cost must be a non-negative number');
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
  test('neutral ratings yield zero scores and equal shares', () => {
    const r = adviseService({ control: 3, ops: 3, scalability: 3, budget: 3, speed: 3 });
    expect(r.errors).toEqual([]);
    r.ranking.forEach((x) => {
      expect(x.score).toBe(0);
      expect(x.share).toBeCloseTo(100 / 3);
    });
  });
  test('shares sum to 100 and reasons are explained', () => {
    const r = adviseService(DEFAULT_DATA.service);
    expect(r.ranking.reduce((a, x) => a + x.share, 0)).toBeCloseTo(100);
    expect(r.best.reasons.length).toBeGreaterThan(0);
  });
  test('out of range and missing ratings are rejected', () => {
    expect(adviseService({ ...DEFAULT_DATA.service, control: 9 }).errors.length).toBe(1);
    expect(adviseService({ control: 3 }).errors.length).toBe(4);
    expect(adviseDeployment({}).errors.length).toBe(5);
  });
});

describe('validateScenario', () => {
  test('all samples are valid', () => { SAMPLES.forEach(({ name, ...data }) => expect(validateScenario({ name, data })).toEqual([])); });
  test('rejects empty names, overlong names, fractional instances, and missing data', () => {
    expect(validateScenario({ name: ' ', data: DEFAULT_DATA }).length).toBeGreaterThan(0);
    expect(validateScenario({ name: 'a'.repeat(81), data: DEFAULT_DATA }).length).toBeGreaterThan(0);
    expect(validateScenario({ name: 'x' }).length).toBeGreaterThan(0);
    expect(validateScenario({ name: 'bad', data: { ...DEFAULT_DATA, workload: { ...W, instances: 1.5 } } })).toContain('Instances must be a whole number');
  });
});
