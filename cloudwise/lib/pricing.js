// Configurable, ILLUSTRATIVE list prices (USD). Edit freely - the whole app recalculates.
// These are rounded approximations for comparison, not official quotes.
export const PRICING = {
  currency: 'USD',
  reviewed: 'Illustrative prices - verify with each provider before purchasing',
  commitment: {
    ondemand: { label: 'On-demand', discount: 0 },
    reserved: { label: '1-year reserved', discount: 0.35 },
    spot: { label: 'Spot / preemptible', discount: 0.65 },
  },
  // Rule-of-thumb overhead per workload type
  workloadFactors: {
    web: { label: 'Web / API', compute: 1, storage: 1 },
    database: { label: 'Database', compute: 1.1, storage: 1.5 },
    analytics: { label: 'Analytics / batch', compute: 1.2, storage: 1.2 },
    ml: { label: 'ML / compute heavy', compute: 1.5, storage: 1 },
  },
  providers: [
    { id: 'aws', name: 'AWS', color: '#f59e0b', vcpuHour: 0.040, ramGbHour: 0.0050, storageGbMonth: 0.08, egressGbRate: 0.09, freeEgressGb: 100 },
    { id: 'azure', name: 'Azure', color: '#3b82f6', vcpuHour: 0.042, ramGbHour: 0.0055, storageGbMonth: 0.075, egressGbRate: 0.087, freeEgressGb: 100 },
    { id: 'gcp', name: 'Google Cloud', color: '#10b981', vcpuHour: 0.033, ramGbHour: 0.0044, storageGbMonth: 0.08, egressGbRate: 0.085, freeEgressGb: 200 },
    { id: 'do', name: 'DigitalOcean', color: '#06b6d4', vcpuHour: 0.018, ramGbHour: 0.0045, storageGbMonth: 0.10, egressGbRate: 0.01, freeEgressGb: 1000 },
    { id: 'linode', name: 'Linode (Akamai)', color: '#8b5cf6', vcpuHour: 0.017, ramGbHour: 0.0040, storageGbMonth: 0.10, egressGbRate: 0.005, freeEgressGb: 1000 },
  ],
};
