import { describe, it, expect } from "vitest";
import { VOLUME_TIERS, computeTotals } from "@/lib/n8n-estimate";

const est = { summary: "", notes: [], services: [{ name: "OpenAI", cost_per_run_usd: 0.01, fixed_monthly_usd: 5 }] };

describe("n8n volume tiers", () => {
  it("up to 2,500 runs stays on Starter", () => {
    expect(VOLUME_TIERS.find((t) => t.runs === 2500)?.plan).toBe("n8n Cloud Starter");
  });
  it("scales per-run service costs with volume", () => {
    const { total } = computeTotals(est, VOLUME_TIERS.find((t) => t.runs === 10000)!);
    expect(total).toBeCloseTo(60 + 5 + 100);
  });
});
