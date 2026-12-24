// Pure CSV / JSON export helpers for CloudWise calculator and simulator results.

export function csvCell(value) {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function formatRow(cells) {
  return cells.map(csvCell).join(',');
}

function fixed(value, digits = 2) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toFixed(digits) : '';
}

export function costComparisonToCsv(comparison) {
  if (!comparison || comparison.errors?.length || !Array.isArray(comparison.results)) {
    throw new Error('Cannot export invalid cost comparison');
  }
  const header = ['Provider ID', 'Provider', 'Instance Hourly (USD)', 'Compute (USD/mo)', 'Storage (USD/mo)', 'Bandwidth (USD/mo)', 'Total Hourly (USD)', 'Total Monthly (USD)', 'Total Yearly (USD)'];
  const lines = comparison.results.map((r) => formatRow([
    r.id,
    r.name,
    fixed(r.instanceHourly, 4),
    fixed(r.compute, 2),
    fixed(r.storage, 2),
    fixed(r.bandwidth, 2),
    fixed(r.hourly, 4),
    fixed(r.monthly, 2),
    fixed(r.yearly, 2),
  ]));
  return [formatRow(header), ...lines].join('\n');
}

export function scalingRowsToCsv(simulation) {
  if (!simulation || simulation.errors?.length || !Array.isArray(simulation.rows)) {
    throw new Error('Cannot export invalid scaling simulation');
  }
  const header = ['Hour', 'Traffic (req/s)', 'Required Instances', 'Provisioned Instances', 'Capacity (req/s)', 'SLA Breach'];
  const lines = simulation.rows.map((r) => formatRow([
    r.label,
    r.traffic,
    r.required,
    r.instances,
    r.capacity,
    r.breach ? 'yes' : 'no',
  ]));
  return [formatRow(header), ...lines].join('\n');
}

export function scenarioToJson(scenario, pretty = true) {
  if (!scenario || typeof scenario !== 'object') {
    throw new Error('Scenario must be an object');
  }
  return JSON.stringify(scenario, null, pretty ? 2 : 0);
}
