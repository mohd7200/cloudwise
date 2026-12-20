export const DEFAULT_DATA = {
  commitment: 'ondemand',
  workload: { type: 'web', cpu: 2, ram: 4, instances: 3, storage: 200, bandwidth: 800, hoursPerMonth: 730 },
  scaling: { pattern: 'daily', baseTraffic: 40, peakTraffic: 400, requestsPerInstance: 100, targetUtilization: 70, minInstances: 2, maxInstances: 10, slaTarget: 99 },
  service: { control: 3, ops: 3, scalability: 4, budget: 3, speed: 4 },
  deploy: { privacy: 3, compliance: 2, costSensitivity: 4, scalability: 4, community: 1 },
};
export const DEFAULT_SCENARIO = { name: 'Untitled scenario', ...DEFAULT_DATA };

export const SAMPLES = [
  { name: 'Startup MVP', ...DEFAULT_DATA, commitment: 'ondemand',
    workload: { type: 'web', cpu: 1, ram: 2, instances: 2, storage: 50, bandwidth: 300, hoursPerMonth: 730 },
    scaling: { ...DEFAULT_DATA.scaling, baseTraffic: 10, peakTraffic: 90, maxInstances: 6 },
    service: { control: 2, ops: 2, scalability: 3, budget: 2, speed: 5 }, deploy: { privacy: 2, compliance: 1, costSensitivity: 5, scalability: 3, community: 1 } },
  { name: 'E-commerce flash sale', ...DEFAULT_DATA, commitment: 'reserved',
    workload: { type: 'web', cpu: 4, ram: 8, instances: 6, storage: 500, bandwidth: 5000, hoursPerMonth: 730 },
    scaling: { pattern: 'spike', baseTraffic: 100, peakTraffic: 3000, requestsPerInstance: 150, targetUtilization: 60, minInstances: 4, maxInstances: 40, slaTarget: 99.5 },
    service: { control: 3, ops: 4, scalability: 5, budget: 4, speed: 3 }, deploy: { privacy: 3, compliance: 3, costSensitivity: 3, scalability: 5, community: 1 } },
  { name: 'Hospital records platform', ...DEFAULT_DATA, commitment: 'reserved',
    workload: { type: 'database', cpu: 8, ram: 32, instances: 3, storage: 4000, bandwidth: 600, hoursPerMonth: 730 },
    scaling: { pattern: 'daily', baseTraffic: 30, peakTraffic: 160, requestsPerInstance: 60, targetUtilization: 65, minInstances: 3, maxInstances: 8, slaTarget: 99.9 },
    service: { control: 5, ops: 4, scalability: 2, budget: 4, speed: 2 }, deploy: { privacy: 5, compliance: 5, costSensitivity: 2, scalability: 2, community: 4 } },
];
