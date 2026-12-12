import { describe, expect, it } from "vitest";
import {
  workloadCollectionSchema,
  workloadItemSchema,
} from "@/schemas/workload";

const validWorkload = {
  id: "wl-1",
  name: "Customer Support Chatbot",
  provider: "openai",
  model: "gpt-4o",
  monthlyRequests: 40000,
  avgInputTokens: 1200,
  avgOutputTokens: 350,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedInputPrefixPct: 45,
  batchableRequestsPct: 10,
};

describe("workloadItemSchema & workloadCollectionSchema", () => {
  it("accepts a valid workload input", () => {
    const result = workloadItemSchema.safeParse(validWorkload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.monthlyRequests).toBe(40000);
      expect(result.data.provider).toBe("openai");
    }
  });

  it("accepts zero tokens as non-negative input/output token counts", () => {
    const result = workloadItemSchema.safeParse({
      ...validWorkload,
      avgInputTokens: 0,
      avgOutputTokens: 0,
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing required fields", () => {
    const result = workloadItemSchema.safeParse({
      ...validWorkload,
      name: "   ",
      provider: "",
      model: "",
      monthlyRequests: "",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const fields = result.error.issues.map((i) => i.path.join("."));
      expect(fields).toContain("name");
      expect(fields).toContain("provider");
      expect(fields).toContain("model");
      expect(fields).toContain("monthlyRequests");
    }
  });

  it("rejects negative or zero monthly request counts and negative tokens", () => {
    const negativeResult = workloadItemSchema.safeParse({
      ...validWorkload,
      monthlyRequests: -100,
      avgInputTokens: -5,
      avgOutputTokens: -1,
    });
    expect(negativeResult.success).toBe(false);
    if (!negativeResult.success) {
      const fields = negativeResult.error.issues.map((i) => i.path.join("."));
      expect(fields).toContain("monthlyRequests");
      expect(fields).toContain("avgInputTokens");
      expect(fields).toContain("avgOutputTokens");
    }

    const zeroRequests = workloadItemSchema.safeParse({
      ...validWorkload,
      monthlyRequests: 0,
    });
    expect(zeroRequests.success).toBe(false);
  });

  it("rejects percentages outside 0 to 100", () => {
    const lowPct = workloadItemSchema.safeParse({
      ...validWorkload,
      repeatedInputPrefixPct: -1,
      batchableRequestsPct: 105,
    });
    expect(lowPct.success).toBe(false);
    if (!lowPct.success) {
      const fields = lowPct.error.issues.map((i) => i.path.join("."));
      expect(fields).toContain("repeatedInputPrefixPct");
      expect(fields).toContain("batchableRequestsPct");
    }
  });

  it("rejects mismatched provider and model combinations", () => {
    const result = workloadItemSchema.safeParse({
      ...validWorkload,
      provider: "anthropic",
      model: "gpt-4o",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toContain("model");
    }
  });

  it("validates multiple workload entries as a collection", () => {
    const result = workloadCollectionSchema.safeParse({
      workloads: [
        validWorkload,
        {
          id: "wl-2",
          name: "Support Ticket Classifier",
          provider: "hosted_open_weight",
          model: "llama-3.3-70b-instruct",
          monthlyRequests: 200000,
          avgInputTokens: 600,
          avgOutputTokens: 50,
          taskType: "classification_extraction",
          qualityRequirement: "cheapest_that_works",
          repeatedInputPrefixPct: 70,
          batchableRequestsPct: 90,
        },
      ],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.workloads).toHaveLength(2);
    }
  });

  it("rejects an empty workload collection", () => {
    const result = workloadCollectionSchema.safeParse({ workloads: [] });
    expect(result.success).toBe(false);
  });
});
