export interface ServiceCost {
  name: string;
  cost_per_run_usd: number;
  fixed_monthly_usd: number;
}

export interface Estimate {
  summary: string;
  services: ServiceCost[];
  notes: string[];
}

export interface VolumeTier {
  runs: number;
  label: string;
  plan: string;
  planCost: number;
}

/** n8n Cloud plans by monthly executions (indicative list prices). */
export const VOLUME_TIERS: VolumeTier[] = [
  { runs: 500, label: "500", plan: "n8n Cloud Starter", planCost: 24 },
  { runs: 2500, label: "2,500", plan: "n8n Cloud Starter", planCost: 24 },
  { runs: 10000, label: "10,000", plan: "n8n Cloud Pro", planCost: 60 },
  { runs: 40000, label: "40,000", plan: "n8n Cloud Business", planCost: 800 },
];

export const computeTotals = (estimate: Estimate, tier: VolumeTier) => {
  const rows = [
    { label: tier.plan, cost: tier.planCost },
    ...estimate.services.map((s) => ({
      label: s.name,
      cost: s.fixed_monthly_usd + s.cost_per_run_usd * tier.runs,
    })),
  ];
  const total = rows.reduce((sum, r) => sum + r.cost, 0);
  return { rows, total };
};
