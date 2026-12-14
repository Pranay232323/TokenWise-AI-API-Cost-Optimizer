import { describe, expect, it } from "vitest";
import {
  calculatePortfolioCost,
  calculateWorkloadCost,
  compareWorkloadAgainstCandidate,
  type CostEngineWorkloadInput,
} from "@/lib/calculator/cost-engine";
import {
  computeTokenCostScaled,
  formatUsd,
  fromScaled,
  toScaled,
} from "@/lib/calculator/precision";
import type { ModelPricingRecord } from "@/types/pricing";

const TEST_CATALOG: readonly ModelPricingRecord[] = [
  {
    providerId: "openai",
    modelId: "fixture-standard",
    displayName: "Fixture Standard",
    inputPricePer1M: 2.5,
    outputPricePer1M: 10.0,
    cachedInputPricePer1M: 1.25,
    batchInputPricePer1M: 1.25,
    batchOutputPricePer1M: 5.0,
    currency: "USD",
    pricingUnit: "per_1M_tokens",
    effectiveDate: "2026-01-01",
    lastVerifiedDate: "2026-12-14",
    officialSourceUrl: "https://example.com/openai",
    availabilityStatus: "active",
    pricingStatus: "verified",
    cacheSupportNote: "50% cache discount",
    batchSupportNote: "50% batch discount",
    qualityTier: "frontier",
    supportedTaskTypes: ["chat", "classification_extraction", "summarization"],
  },
  {
    providerId: "openai",
    modelId: "fixture-mini",
    displayName: "Fixture Mini",
    inputPricePer1M: 0.15,
    outputPricePer1M: 0.6,
    cachedInputPricePer1M: 0.075,
    batchInputPricePer1M: 0.075,
    batchOutputPricePer1M: 0.3,
    currency: "USD",
    pricingUnit: "per_1M_tokens",
    effectiveDate: "2026-01-01",
    lastVerifiedDate: "2026-12-14",
    officialSourceUrl: "https://example.com/openai-mini",
    availabilityStatus: "active",
    pricingStatus: "verified",
    cacheSupportNote: "50% cache discount",
    batchSupportNote: "50% batch discount",
    qualityTier: "economy",
    supportedTaskTypes: ["chat", "classification_extraction", "summarization"],
  },
  {
    providerId: "anthropic",
    modelId: "fixture-premium",
    displayName: "Fixture Premium",
    inputPricePer1M: 5.0,
    outputPricePer1M: 25.0,
    cachedInputPricePer1M: 0.5,
    batchInputPricePer1M: 2.5,
    batchOutputPricePer1M: 12.5,
    currency: "USD",
    pricingUnit: "per_1M_tokens",
    effectiveDate: null,
    lastVerifiedDate: "2026-12-14",
    officialSourceUrl: "https://example.com/anthropic",
    availabilityStatus: "active",
    pricingStatus: "verified",
    cacheSupportNote: "90% cache read discount",
    batchSupportNote: "50% batch discount",
    qualityTier: "frontier",
    supportedTaskTypes: ["chat", "classification_extraction", "summarization"],
  },
  {
    providerId: "deepseek",
    modelId: "fixture-no-batch",
    displayName: "Fixture No Batch",
    inputPricePer1M: 0.3,
    outputPricePer1M: 1.2,
    cachedInputPricePer1M: null,
    batchInputPricePer1M: null,
    batchOutputPricePer1M: null,
    currency: "USD",
    pricingUnit: "per_1M_tokens",
    effectiveDate: null,
    lastVerifiedDate: "2026-12-14",
    officialSourceUrl: "https://example.com/deepseek",
    availabilityStatus: "active",
    pricingStatus: "verified",
    cacheSupportNote: "Caching unavailable for fixture",
    batchSupportNote: "Batch API unavailable for fixture",
    qualityTier: "balanced",
    supportedTaskTypes: ["chat", "classification_extraction"],
  },
  {
    providerId: "groq",
    modelId: "fixture-unknown",
    displayName: "Fixture Unknown",
    inputPricePer1M: null,
    outputPricePer1M: null,
    cachedInputPricePer1M: null,
    batchInputPricePer1M: null,
    batchOutputPricePer1M: null,
    currency: "USD",
    pricingUnit: "per_1M_tokens",
    effectiveDate: null,
    lastVerifiedDate: "2026-12-14",
    officialSourceUrl: "https://example.com/groq",
    availabilityStatus: "enterprise_only",
    pricingStatus: "unknown",
    statusReason: "Enterprise quote required.",
    cacheSupportNote: "Unknown",
    batchSupportNote: "Unknown",
    qualityTier: "balanced",
    supportedTaskTypes: ["chat"],
  },
  {
    providerId: "self_hosted",
    modelId: "self-hosted-custom",
    displayName: "Self-Hosted",
    inputPricePer1M: null,
    outputPricePer1M: null,
    cachedInputPricePer1M: null,
    batchInputPricePer1M: null,
    batchOutputPricePer1M: null,
    currency: "USD",
    pricingUnit: "per_1M_tokens",
    effectiveDate: null,
    lastVerifiedDate: "2026-12-14",
    officialSourceUrl: "",
    availabilityStatus: "self_hosted",
    pricingStatus: "not_applicable",
    statusReason: "Hosting infrastructure costs excluded.",
    cacheSupportNote: "N/A",
    batchSupportNote: "N/A",
    qualityTier: "balanced",
    supportedTaskTypes: ["chat"],
  },
];

function makeWorkload(
  overrides: Partial<CostEngineWorkloadInput> = {}
): CostEngineWorkloadInput {
  return {
    id: "wl-1",
    name: "Support Chatbot",
    provider: "openai",
    model: "fixture-standard",
    monthlyRequests: 1000,
    avgInputTokens: 2000,
    avgOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "cheapest_that_works",
    repeatedInputPrefixPct: 0,
    batchableRequestsPct: 0,
    ...overrides,
  };
}

describe("Deterministic Cost Engine", () => {
  it("1 & 3. calculates exact basic input, output, monthly total, and annual cost", () => {
    // 1,000 reqs * 2,000 in = 2,000,000 tokens -> 2 * $2.50 = $5.00
    // 1,000 reqs * 500 out = 500,000 tokens -> 0.5 * $10.00 = $5.00
    // Monthly = $10.00, Annual = $120.00
    const result = calculateWorkloadCost(makeWorkload(), TEST_CATALOG);

    expect(result.status).toBe("calculated");
    expect(result.baseline?.monthlyInputTokens).toBe(2_000_000);
    expect(result.baseline?.monthlyOutputTokens).toBe(500_000);
    expect(result.baseline?.monthlyInputCostUsd).toBe(5);
    expect(result.baseline?.monthlyOutputCostUsd).toBe(5);
    expect(result.baseline?.monthlyTotalCostUsd).toBe(10);
    expect(result.baseline?.annualTotalCostUsd).toBe(120);
  });

  it("2. aggregates multiple workloads accurately and flags partial pricing warnings", () => {
    const w1 = makeWorkload({
      id: "w1",
      monthlyRequests: 1000,
      avgInputTokens: 2000,
      avgOutputTokens: 500,
    }); // $10.00/mo
    const w2 = makeWorkload({
      id: "w2",
      model: "fixture-mini",
      monthlyRequests: 10_000,
      avgInputTokens: 1000,
      avgOutputTokens: 500,
    }); // 10M * 0.15 + 5M * 0.60 = $1.50 + $3.00 = $4.50/mo
    const wUnknown = makeWorkload({
      id: "w3",
      provider: "groq",
      model: "fixture-unknown",
    });

    const summary = calculatePortfolioCost([w1, w2, wUnknown], TEST_CATALOG);

    expect(summary.calculatedCount).toBe(2);
    expect(summary.unavailableCount).toBe(1);
    expect(summary.hasPartialPricingWarning).toBe(true);
    expect(summary.totalMonthlyBaselineUsd).toBe(14.5);
    expect(summary.totalAnnualBaselineUsd).toBe(174);
    expect(summary.totalMonthlyInputUsd).toBe(6.5);
    expect(summary.totalMonthlyOutputUsd).toBe(8);
  });

  it("4. handles zero requests correctly ($0 cost)", () => {
    const result = calculateWorkloadCost(
      makeWorkload({ monthlyRequests: 0 }),
      TEST_CATALOG
    );

    expect(result.status).toBe("calculated");
    expect(result.baseline?.monthlyTotalCostUsd).toBe(0);
    expect(result.baseline?.annualTotalCostUsd).toBe(0);
  });

  it("5. handles zero input tokens correctly", () => {
    const result = calculateWorkloadCost(
      makeWorkload({ avgInputTokens: 0, avgOutputTokens: 500 }),
      TEST_CATALOG
    );

    expect(result.status).toBe("calculated");
    expect(result.baseline?.monthlyInputCostUsd).toBe(0);
    expect(result.baseline?.monthlyOutputCostUsd).toBe(5);
    expect(result.baseline?.monthlyTotalCostUsd).toBe(5);
  });

  it("6. handles zero output tokens correctly", () => {
    const result = calculateWorkloadCost(
      makeWorkload({ avgInputTokens: 2000, avgOutputTokens: 0 }),
      TEST_CATALOG
    );

    expect(result.status).toBe("calculated");
    expect(result.baseline?.monthlyInputCostUsd).toBe(5);
    expect(result.baseline?.monthlyOutputCostUsd).toBe(0);
    expect(result.baseline?.monthlyTotalCostUsd).toBe(5);
  });

  it("7. rejects invalid negative, NaN, Infinity, and >100% inputs", () => {
    const negReqs = calculateWorkloadCost(
      makeWorkload({ monthlyRequests: -10 }),
      TEST_CATALOG
    );
    expect(negReqs.status).toBe("invalid_input");

    const nanInput = calculateWorkloadCost(
      makeWorkload({ avgInputTokens: Number.NaN }),
      TEST_CATALOG
    );
    expect(nanInput.status).toBe("invalid_input");

    const infOutput = calculateWorkloadCost(
      makeWorkload({ avgOutputTokens: Number.POSITIVE_INFINITY }),
      TEST_CATALOG
    );
    expect(infOutput.status).toBe("invalid_input");

    const badPct = calculateWorkloadCost(
      makeWorkload({ repeatedInputPrefixPct: 120 }),
      TEST_CATALOG
    );
    expect(badPct.status).toBe("invalid_input");
  });

  it("8 & 20. handles missing model pricing and unsupported provider/model combinations safely", () => {
    const missing = calculateWorkloadCost(
      makeWorkload({ provider: "openai", model: "nonexistent-model" }),
      TEST_CATALOG
    );

    expect(missing.status).toBe("pricing_unavailable");
    expect(missing.pricingStatus).toBe("missing_catalog_entry");
    expect(missing.baseline).toBeNull();
  });

  it("9. handles unknown pricing and self-hosted N/A pricing without returning $0", () => {
    const unknown = calculateWorkloadCost(
      makeWorkload({ provider: "groq", model: "fixture-unknown" }),
      TEST_CATALOG
    );
    expect(unknown.status).toBe("pricing_unavailable");
    expect(unknown.baseline).toBeNull();

    const selfHosted = calculateWorkloadCost(
      makeWorkload({ provider: "self_hosted", model: "self-hosted-custom" }),
      TEST_CATALOG
    );
    expect(selfHosted.status).toBe("not_applicable");
    expect(selfHosted.baseline).toBeNull();
  });

  it("10, 11 & 12. calculates cached, uncached, and mixed cached/uncached input cost without discounting output", () => {
    // 100% cached input: 2M cached * $1.25 = $2.50; output stays $5.00 -> $7.50 total
    const fullCached = calculateWorkloadCost(
      makeWorkload({ repeatedInputPrefixPct: 100 }),
      TEST_CATALOG
    );
    expect(fullCached.caching?.available).toBe(true);
    expect(fullCached.caching?.cachedInputTokens).toBe(2_000_000);
    expect(fullCached.caching?.uncachedInputTokens).toBe(0);
    expect(fullCached.caching?.cachedInputCostUsd).toBe(2.5);
    expect(fullCached.caching?.uncachedInputCostUsd).toBe(0);
    expect(fullCached.caching?.outputCostUsd).toBe(5);
    expect(fullCached.caching?.monthlyTotalCostUsd).toBe(7.5);
    expect(fullCached.caching?.monthlySavingsUsd).toBe(2.5);

    // 0% cached (100% uncached): input = $5.00, output = $5.00 -> $0 savings
    const uncached = calculateWorkloadCost(
      makeWorkload({ repeatedInputPrefixPct: 0 }),
      TEST_CATALOG
    );
    expect(uncached.caching?.cachedInputCostUsd).toBe(0);
    expect(uncached.caching?.uncachedInputCostUsd).toBe(5);
    expect(uncached.caching?.monthlySavingsUsd).toBe(0);

    // 40% cached / 60% uncached:
    // 800k * 1.25/1M = $1.00 + 1.2M * 2.50/1M = $3.00 -> $4.00 input + $5.00 output = $9.00
    const mixed = calculateWorkloadCost(
      makeWorkload({ repeatedInputPrefixPct: 40 }),
      TEST_CATALOG
    );
    expect(mixed.caching?.cachedInputCostUsd).toBe(1);
    expect(mixed.caching?.uncachedInputCostUsd).toBe(3);
    expect(mixed.caching?.totalInputCostUsd).toBe(4);
    expect(mixed.caching?.monthlyTotalCostUsd).toBe(9);
    expect(mixed.caching?.monthlySavingsUsd).toBe(1);
    expect(mixed.caching?.savingsPercentage).toBe(10);
  });

  it("13 & 14. calculates batch pricing accurately and handles models/workloads without batch eligibility", () => {
    // 60% batchable on fixture-standard (50% off input & output for 60% share):
    // Input: 1.2M * $1.25 + 0.8M * $2.50 = $1.50 + $2.00 = $3.50
    // Output: 0.3M * $5.00 + 0.2M * $10.00 = $1.50 + $2.00 = $3.50
    // Total = $7.00 -> saves $3.00 (30%)
    const batchEligible = calculateWorkloadCost(
      makeWorkload({ batchableRequestsPct: 60 }),
      TEST_CATALOG
    );
    expect(batchEligible.batch?.available).toBe(true);
    expect(batchEligible.batch?.batchInputCostUsd).toBe(1.5);
    expect(batchEligible.batch?.standardInputCostUsd).toBe(2);
    expect(batchEligible.batch?.batchOutputCostUsd).toBe(1.5);
    expect(batchEligible.batch?.standardOutputCostUsd).toBe(2);
    expect(batchEligible.batch?.monthlyTotalCostUsd).toBe(7);
    expect(batchEligible.batch?.monthlySavingsUsd).toBe(3);
    expect(batchEligible.batch?.savingsPercentage).toBe(30);

    // 0% batchable -> $0 savings
    const zeroBatch = calculateWorkloadCost(
      makeWorkload({ batchableRequestsPct: 0 }),
      TEST_CATALOG
    );
    expect(zeroBatch.batch?.monthlySavingsUsd).toBe(0);

    // Model without batch pricing support -> unavailable
    const unsupportedBatch = calculateWorkloadCost(
      makeWorkload({
        provider: "deepseek",
        model: "fixture-no-batch",
        batchableRequestsPct: 80,
      }),
      TEST_CATALOG
    );
    expect(unsupportedBatch.batch?.available).toBe(false);
    expect(unsupportedBatch.batch?.monthlyTotalCostUsd).toBeNull();
    expect(unsupportedBatch.caching?.available).toBe(false);
  });

  it("15 & 16. identifies compatible cheaper alternative models and calculates exact savings percentage", () => {
    const result = calculateWorkloadCost(
      makeWorkload({ qualityRequirement: "cheapest_that_works" }),
      TEST_CATALOG
    );

    const miniAlt = result.alternatives.find(
      (a) => a.modelId === "fixture-mini"
    );
    expect(miniAlt).toBeDefined();
    // 2M * 0.15 + 0.5M * 0.60 = $0.30 + $0.30 = $0.60/mo vs $10.00 -> saves $9.40 (94%)
    expect(miniAlt?.alternativeMonthlyCostUsd).toBe(0.6);
    expect(miniAlt?.monthlySavingsUsd).toBe(9.4);
    expect(miniAlt?.percentageDifference).toBe(94);

    // Must stay frontier excludes economy fixture-mini
    const frontierOnly = calculateWorkloadCost(
      makeWorkload({ qualityRequirement: "must_stay_frontier" }),
      TEST_CATALOG
    );
    expect(
      frontierOnly.alternatives.find((a) => a.modelId === "fixture-mini")
    ).toBeUndefined();
  });

  it("17. reports zero savings when candidate alternative costs more", () => {
    const comparison = compareWorkloadAgainstCandidate(
      makeWorkload(),
      TEST_CATALOG[0],
      TEST_CATALOG[2], // fixture-premium ($5/$25) -> 2M*5 + 0.5M*25 = $22.50 vs $10.00
      toScaled(10),
      toScaled(2_000_000),
      toScaled(500_000)
    );

    expect(comparison).not.toBeNull();
    expect(comparison?.hasSavings).toBe(false);
    expect(comparison?.monthlySavingsUsd).toBe(0);
    expect(comparison?.monthlyDifferenceUsd).toBe(-12.5);
    expect(comparison?.percentageDifference).toBe(-125);
  });

  it("18. prevents double-counting when combining prompt caching and batch processing", () => {
    // Suppose 50% repeated input prefix AND 100% batchable requests on fixture-standard:
    // Baseline: Input $5.00 + Output $5.00 = $10.00
    // Standalone Caching (50%): saves $1.25 -> $8.75
    // Standalone Batch (100%): saves $5.00 -> $5.00
    // Naive double-counting sum would claim $1.25 + $5.00 = $6.25 savings ($3.75 final).
    // Ordered non-double-counted pipeline:
    //   1M cached input tokens @ $1.25 = $1.25
    //   1M remaining uncached input tokens * 100% batch @ $1.25 = $1.25
    //   0.5M output tokens * 100% batch @ $5.00 = $2.50
    //   Total final = $5.00 -> Combined savings = $5.00 (NOT $6.25!)
    const result = calculateWorkloadCost(
      makeWorkload({
        repeatedInputPrefixPct: 50,
        batchableRequestsPct: 100,
      }),
      TEST_CATALOG
    );

    expect(result.combinedOptimization?.cachingSavingsUsd).toBe(1.25);
    expect(result.combinedOptimization?.incrementalBatchSavingsUsd).toBe(3.75);
    expect(result.combinedOptimization?.totalMonthlySavingsUsd).toBe(5);
    expect(result.combinedOptimization?.finalMonthlyCostUsd).toBe(5);
    expect(result.combinedOptimization?.totalSavingsPercentage).toBe(50);
  });

  it("19. maintains decimal precision without IEEE-754 drift and formats sub-cent amounts accurately", () => {
    // 100,000 tokens * $0.075/1M = $0.0075 exact (not 0.007500000000000001)
    const scaled = computeTokenCostScaled(toScaled(100_000), 0.075);
    expect(fromScaled(scaled)).toBe(0.0075);
    expect(formatUsd(0.0075)).toBe("$0.0075");
    expect(formatUsd(1234.5)).toBe("$1,234.50");
  });
});
