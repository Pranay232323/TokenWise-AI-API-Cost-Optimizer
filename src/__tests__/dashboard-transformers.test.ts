import { describe, expect, it } from "vitest";
import {
  calculatePortfolioCost,
  type CostEngineWorkloadInput,
} from "@/lib/calculator/cost-engine";
import {
  buildDashboardOverviewMetrics,
  buildInputOutputSplitData,
  buildOptimizationSummaries,
  buildProviderModelComparisonData,
  buildSpendingDistributionData,
  buildWorkloadTableRows,
} from "@/lib/dashboard/transformers";
import type { ModelPricingRecord } from "@/types/pricing";

const TEST_CATALOG: readonly ModelPricingRecord[] = [
  {
    providerId: "openai",
    modelId: "gpt-4o",
    displayName: "GPT-4o",
    inputPricePer1M: 2.5,
    outputPricePer1M: 10.0,
    cachedInputPricePer1M: 1.25,
    batchInputPricePer1M: 1.25,
    batchOutputPricePer1M: 5.0,
    currency: "USD",
    pricingUnit: "per_1M_tokens",
    effectiveDate: null,
    lastVerifiedDate: "2026-12-14",
    officialSourceUrl: "https://developers.openai.com/api/docs/pricing",
    availabilityStatus: "deprecated",
    pricingStatus: "verified",
    cacheSupportNote: "50% cache discount",
    batchSupportNote: "50% batch discount",
    qualityTier: "frontier",
    supportedTaskTypes: ["chat", "classification_extraction"],
  },
  {
    providerId: "google_gemini",
    modelId: "gemini-2.5-flash",
    displayName: "Gemini 2.5 Flash",
    inputPricePer1M: 0.3,
    outputPricePer1M: 2.5,
    cachedInputPricePer1M: 0.03,
    batchInputPricePer1M: 0.15,
    batchOutputPricePer1M: 1.25,
    currency: "USD",
    pricingUnit: "per_1M_tokens",
    effectiveDate: null,
    lastVerifiedDate: "2026-12-14",
    officialSourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    availabilityStatus: "active",
    pricingStatus: "verified",
    cacheSupportNote: "90% cache discount",
    batchSupportNote: "50% batch discount",
    qualityTier: "balanced",
    supportedTaskTypes: ["chat", "classification_extraction"],
  },
  {
    providerId: "groq",
    modelId: "openai/gpt-oss-120b",
    displayName: "GPT-OSS 120B (Groq)",
    inputPricePer1M: null,
    outputPricePer1M: null,
    cachedInputPricePer1M: null,
    batchInputPricePer1M: null,
    batchOutputPricePer1M: null,
    currency: "USD",
    pricingUnit: "per_1M_tokens",
    effectiveDate: null,
    lastVerifiedDate: "2026-12-14",
    officialSourceUrl: "https://console.groq.com/docs/models",
    availabilityStatus: "active",
    pricingStatus: "unknown",
    statusReason: "Range variance across tiers.",
    cacheSupportNote: "Unavailable",
    batchSupportNote: "Unavailable",
    qualityTier: "balanced",
    supportedTaskTypes: ["chat"],
  },
];

const sampleInputs: CostEngineWorkloadInput[] = [
  {
    id: "w1",
    name: "Chatbot A",
    provider: "openai",
    model: "gpt-4o",
    monthlyRequests: 1000,
    avgInputTokens: 2000,
    avgOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedInputPrefixPct: 50,
    batchableRequestsPct: 100,
  }, // $5 in + $5 out = $10/mo ($120/yr)
  {
    id: "w2",
    name: "Chatbot B",
    provider: "openai",
    model: "gpt-4o",
    monthlyRequests: 1000,
    avgInputTokens: 2000,
    avgOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedInputPrefixPct: 0,
    batchableRequestsPct: 0,
  }, // $5 in + $5 out = $10/mo ($120/yr)
  {
    id: "w3",
    name: "Classifier",
    provider: "google_gemini",
    model: "gemini-2.5-flash",
    monthlyRequests: 10000,
    avgInputTokens: 1000,
    avgOutputTokens: 200,
    taskType: "classification_extraction",
    qualityRequirement: "cheapest_that_works",
    repeatedInputPrefixPct: 50,
    batchableRequestsPct: 50,
  }, // 10M*0.30 + 2M*2.50 = $3 + $5 = $8/mo ($96/yr)
  {
    id: "w4",
    name: "Unknown Host Model",
    provider: "groq",
    model: "openai/gpt-oss-120b",
    monthlyRequests: 5000,
    avgInputTokens: 1000,
    avgOutputTokens: 200,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedInputPrefixPct: 0,
    batchableRequestsPct: 0,
  }, // unknown -> excluded
];

describe("Dashboard data transformers", () => {
  it("computes monthly/annual totals and partial-pricing flags without treating unknown as $0", () => {
    const portfolio = calculatePortfolioCost(sampleInputs, TEST_CATALOG);
    const metrics = buildDashboardOverviewMetrics(portfolio);

    expect(metrics.totalWorkloadsCount).toBe(4);
    expect(metrics.pricedWorkloadsCount).toBe(3);
    expect(metrics.unavailableWorkloadsCount).toBe(1);
    expect(metrics.isPartialEstimate).toBe(true);
    expect(metrics.totalMonthlyBaselineUsd).toBe(28);
    expect(metrics.totalAnnualBaselineUsd).toBe(336);
  });

  it("handles empty workloads cleanly", () => {
    const portfolio = calculatePortfolioCost([], TEST_CATALOG);
    const metrics = buildDashboardOverviewMetrics(portfolio);

    expect(metrics.totalWorkloadsCount).toBe(0);
    expect(metrics.hasAnyPricedWorkloads).toBe(false);
    expect(metrics.totalMonthlyBaselineUsd).toBeNull();
    expect(buildSpendingDistributionData(portfolio)).toEqual([]);
    expect(buildInputOutputSplitData(portfolio)).toEqual([]);
    expect(buildProviderModelComparisonData(portfolio)).toEqual([]);
  });

  it("groups spending by workload and by provider/model while excluding unknown-price entries", () => {
    const portfolio = calculatePortfolioCost(sampleInputs, TEST_CATALOG);

    const workloadChart = buildSpendingDistributionData(portfolio, "monthly");
    expect(workloadChart).toHaveLength(3);
    expect(workloadChart.map((d) => d.workloadId)).not.toContain("w4");
    expect(workloadChart[0].costUsd).toBe(10);

    const providerModelChart = buildProviderModelComparisonData(
      portfolio,
      "monthly"
    );
    expect(providerModelChart).toHaveLength(2);
    expect(providerModelChart[0].groupKey).toBe("openai:gpt-4o");
    expect(providerModelChart[0].workloadCount).toBe(2);
    expect(providerModelChart[0].costUsd).toBe(20);
    expect(providerModelChart[1].groupKey).toBe(
      "google_gemini:gemini-2.5-flash"
    );
    expect(providerModelChart[1].costUsd).toBe(8);
  });

  it("computes exact input vs output split for monthly and annual views", () => {
    const portfolio = calculatePortfolioCost(sampleInputs, TEST_CATALOG);

    // Total input: $5 + $5 + $3 = $13; Total output: $5 + $5 + $5 = $15
    const monthlySplit = buildInputOutputSplitData(portfolio, "monthly");
    expect(monthlySplit).toHaveLength(2);
    expect(monthlySplit[0].costUsd).toBe(13);
    expect(monthlySplit[1].costUsd).toBe(15);

    const annualSplit = buildInputOutputSplitData(portfolio, "annual");
    expect(annualSplit[0].costUsd).toBe(156);
    expect(annualSplit[1].costUsd).toBe(180);
  });

  it("sorts workload rows while keeping unavailable rows at the bottom", () => {
    const portfolio = calculatePortfolioCost(sampleInputs, TEST_CATALOG);

    const desc = buildWorkloadTableRows(portfolio, sampleInputs, "desc");
    expect(desc.map((r) => r.workloadId)).toEqual(["w1", "w2", "w3", "w4"]);
    expect(desc[3].monthlyCostUsd).toBeNull();

    const asc = buildWorkloadTableRows(portfolio, sampleInputs, "asc");
    expect(asc.map((r) => r.workloadId)).toEqual(["w3", "w1", "w2", "w4"]);
    expect(asc[3].monthlyCostUsd).toBeNull();
  });

  it("preserves optimization summaries without double-counting or inventing savings for unavailable pricing", () => {
    const portfolio = calculatePortfolioCost(sampleInputs, TEST_CATALOG);
    const summaries = buildOptimizationSummaries(portfolio);

    const w1 = summaries.find((s) => s.workloadId === "w1");
    expect(w1?.caching?.monthlySavingsUsd).toBe(1.25);
    expect(w1?.batch?.monthlySavingsUsd).toBe(5);
    expect(w1?.combinedOptimization?.totalMonthlySavingsUsd).toBe(5);

    const w4 = summaries.find((s) => s.workloadId === "w4");
    expect(w4?.status).toBe("pricing_unavailable");
    expect(w4?.combinedOptimization).toBeNull();
  });
});
