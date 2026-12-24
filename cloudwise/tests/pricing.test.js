import { PRICING } from '../lib/pricing';
import { DEFAULT_SCENARIO, SAMPLES } from '../lib/samples';
import { validateScenario } from '../lib/calc';

describe('PRICING catalog integrity', () => {
  test('has unique provider IDs and valid hex colors', () => {
    const ids = PRICING.providers.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    PRICING.providers.forEach((p) => {
      expect(p.name.length).toBeGreaterThan(0);
      expect(p.color).toMatch(/^#[0-9a-f]{6}$/i);
      expect(p.vcpuHour).toBeGreaterThan(0);
      expect(p.ramGbHour).toBeGreaterThan(0);
      expect(p.storageGbMonth).toBeGreaterThan(0);
      expect(p.egressGbRate).toBeGreaterThanOrEqual(0);
      expect(p.freeEgressGb).toBeGreaterThanOrEqual(0);
    });
  });

  test('commitment discounts stay between 0 and 1', () => {
    Object.values(PRICING.commitment).forEach((c) => {
      expect(c.discount).toBeGreaterThanOrEqual(0);
      expect(c.discount).toBeLessThan(1);
    });
  });
});

describe('SAMPLES integrity', () => {
  test('default scenario is valid', () => {
    const { name, ...data } = DEFAULT_SCENARIO;
    expect(validateScenario({ name, data })).toEqual([]);
  });

  test('sample scenarios have unique names and valid payloads', () => {
    const names = SAMPLES.map((s) => s.name);
    expect(new Set(names).size).toBe(names.length);
    SAMPLES.forEach(({ name, ...data }) => {
      expect(validateScenario({ name, data })).toEqual([]);
    });
  });
});
