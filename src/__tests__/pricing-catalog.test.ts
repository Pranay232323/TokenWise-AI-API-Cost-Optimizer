import { describe, expect, it } from "vitest";
import {
  getModelPricingRecord,
  MODEL_PRICING_CATALOG,
  PRICING_CATALOG_METADATA,
} from "@/config/pricing-catalog";
import { PROVIDERS_CATALOG } from "@/config/providers";
import { calculateWorkloadCost } from "@/lib/calculator/cost-engine";

describe("Verified pricing catalog integrity", () => {
  it("uses USD per 1M tokens and includes verification metadata", () => {
    expect(PRICING_CATALOG_METADATA.currency).toBe("USD");
    expect(PRICING_CATALOG_METADATA.pricingUnit).toBe("per_1M_tokens");
    expect(PRICING_CATALOG_METADATA.lastVerifiedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("maps every model in PROVIDERS_CATALOG to an explicit pricing catalog record", () => {
    for (const provider of PROVIDERS_CATALOG) {
      for (const model of provider.models) {
        const pricing = getModelPricingRecord(provider.id, model.id);
        expect(
          pricing,
          `Missing pricing record for ${provider.id}:${model.id}`
        ).not.toBeNull();
      }
    }
  });

  it("ensures verified models have non-null rates and official source URLs, while unknown/unavailable/self-hosted have null rates", () => {
    for (const record of MODEL_PRICING_CATALOG) {
      if (record.pricingStatus === "verified") {
        expect(record.inputPricePer1M).not.toBeNull();
        expect(record.outputPricePer1M).not.toBeNull();
        expect(record.officialSourceUrl).toMatch(/^https:\/\//);
      } else {
        expect(record.inputPricePer1M).toBeNull();
        expect(record.outputPricePer1M).toBeNull();
        expect(record.statusReason).toBeTruthy();
      }
    }
  });

  it("marks shut-down, conflicting-tier, and deprecated-new-user models accurately after audit", () => {
    const o3Mini = getModelPricingRecord("openai", "o3-mini");
    expect(o3Mini?.availabilityStatus).toBe("deprecated");
    expect(o3Mini?.pricingStatus).toBe("unavailable");
    expect(o3Mini?.inputPricePer1M).toBeNull();

    const gpt41 = getModelPricingRecord("openai", "gpt-4.1");
    expect(gpt41?.pricingStatus).toBe("unknown");
    expect(gpt41?.inputPricePer1M).toBeNull();

    const groq120b = getModelPricingRecord("groq", "openai/gpt-oss-120b");
    expect(groq120b?.pricingStatus).toBe("unknown");
    expect(groq120b?.inputPricePer1M).toBeNull();

    const gpt4o = getModelPricingRecord("openai", "gpt-4o");
    expect(gpt4o?.availabilityStatus).toBe("deprecated");
    expect(gpt4o?.pricingStatus).toBe("verified");
  });

  it("never recommends deprecated models (gpt-4o, gpt-4o-mini, gemini-2.5-flash-lite) as active alternatives", () => {
    const result = calculateWorkloadCost({
      id: "alt-check",
      name: "Expensive Claude Workload",
      provider: "anthropic",
      model: "claude-sonnet-4",
      monthlyRequests: 10000,
      avgInputTokens: 1000,
      avgOutputTokens: 500,
      taskType: "chat",
      qualityRequirement: "cheapest_that_works",
      repeatedInputPrefixPct: 0,
      batchableRequestsPct: 0,
    });

    expect(result.status).toBe("calculated");
    const recommendedIds = result.alternatives.map((a) => a.modelId);
    expect(recommendedIds).not.toContain("gpt-4o");
    expect(recommendedIds).not.toContain("gpt-4o-mini");
    expect(recommendedIds).not.toContain("gemini-2.5-flash-lite");
    expect(recommendedIds).not.toContain("o3-mini");
  });

  it("marks Groq GPT-OSS models as pricing_unavailable rather than assuming a rate", () => {
    for (const modelId of ["openai/gpt-oss-120b", "openai/gpt-oss-20b"]) {
      const result = calculateWorkloadCost({
        id: `groq-${modelId}`,
        name: "Groq GPT-OSS Workload",
        provider: "groq",
        model: modelId,
        monthlyRequests: 50000,
        avgInputTokens: 1000,
        avgOutputTokens: 250,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedInputPrefixPct: 0,
        batchableRequestsPct: 0,
      });

      expect(result.status).toBe("pricing_unavailable");
      expect(result.pricingStatus).toBe("unknown");
      expect(result.baseline).toBeNull();
    }
  });
});
