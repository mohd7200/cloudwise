import { csvCell, costComparisonToCsv, scalingRowsToCsv, scenarioToJson } from '../lib/export';
import { compareCosts, simulateScaling } from '../lib/calc';
import { DEFAULT_DATA, DEFAULT_SCENARIO } from '../lib/samples';

describe('export helpers', () => {
  test('csvCell escapes commas, quotes, and newlines', () => {
    expect(csvCell('plain')).toBe('plain');
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell('line1\nline2')).toBe('"line1\nline2"');
    expect(csvCell(null)).toBe('');
  });

  test('costComparisonToCsv produces header plus one row per provider', () => {
    const comparison = compareCosts(DEFAULT_DATA.workload);
    const lines = costComparisonToCsv(comparison).split('\n');
    expect(lines).toHaveLength(comparison.results.length + 1);
    expect(lines[0]).toContain('Provider ID');
    expect(lines[1]).toContain(comparison.results[0].id);
  });

  test('scalingRowsToCsv produces header plus 24 hourly rows', () => {
    const sim = simulateScaling(DEFAULT_DATA.scaling, 0.1);
    const lines = scalingRowsToCsv(sim).split('\n');
    expect(lines).toHaveLength(25);
    expect(lines[0]).toContain('SLA Breach');
    expect(lines[1].startsWith('00:00,')).toBe(true);
  });

  test('scenarioToJson serializes valid scenario payloads', () => {
    const json = scenarioToJson(DEFAULT_SCENARIO);
    expect(JSON.parse(json)).toEqual(DEFAULT_SCENARIO);
    expect(scenarioToJson(DEFAULT_SCENARIO, false)).not.toContain('\n');
  });

  test('throws clear errors for invalid export inputs', () => {
    expect(() => costComparisonToCsv({ errors: ['bad'], results: [] })).toThrow('invalid cost comparison');
    expect(() => scalingRowsToCsv({ errors: ['bad'] })).toThrow('invalid scaling simulation');
    expect(() => scenarioToJson(null)).toThrow('Scenario must be an object');
  });
});
