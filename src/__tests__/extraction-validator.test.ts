import { describe, expect, it } from "vitest";
import {
  ExtractionValidationError,
  parseAndValidateGeminiPayload,
} from "@/lib/extraction/validator";
import { WORKLOAD_FIELD_KEYS, type ExtractionBudgetStatus } from "@/types/extraction";

const mockBudgetStatus: ExtractionBudgetStatus = {
  remainingRequestsToday: 249,
  dailyRequestLimit: 250,
  remainingBudgetUsd: 4.99,
  dailyBudgetCapUsd: 5.0,
};

function makeProvenance(
  overrides: Partial<
    Record<
      (typeof WORKLOAD_FIELD_KEYS)[number],
      { status: "provided" | "inferred" | "needs_confirmation" | "missing"; confidence: "high" | "medium" | "low"; reason?: string }
    >
  > = {}
) {
  const base = {
    name: { status: "provided" as const, confidence: "high" as const },
    provider: { status: "provided" as const, confidence: "high" as const },
    model: { status: "provided" as const, confidence: "high" as const },
    monthlyRequests: { status: "provided" as const, confidence: "high" as const },
    avgInputTokens: { status: "provided" as const, confidence: "high" as const },
    avgOutputTokens: { status: "provided" as const, confidence: "high" as const },
    taskType: { status: "provided" as const, confidence: "high" as const },
    qualityRequirement: {
      status: "inferred" as const,
      confidence: "medium" as const,
      reason: 'User stated "good enough quality is fine".',
    },
    repeatedInputPrefixPct: { status: "missing" as const, confidence: "low" as const },
    batchableRequestsPct: { status: "missing" as const, confidence: "low" as const },
  };
  return { ...base, ...overrides };
}

function makeValidWorkloadRecord(overrides?: {
  values?: Record<string, unknown>;
  fieldProvenance?: Record<string, unknown>;
  clarificationMessages?: string[];
}) {
  return {
      values: {
        name: "Customer Support Chatbot",
        provider: "openai",
        model: "gpt-4o",
        monthlyRequests: 40000,
        avgInputTokens: 2000,
        avgOutputTokens: 500,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedInputPrefixPct: null,
        batchableRequestsPct: null,
        ...(overrides?.values ?? {}),
      },
      fieldProvenance: {
        ...makeProvenance({
          qualityRequirement: {
            status: "inferred",
            confidence: "medium",
            reason: 'User stated "good enough accuracy is fine for support chat".',
          },
        }),
        ...(overrides?.fieldProvenance ?? {}),
      },
    clarificationMessages: overrides?.clarificationMessages ?? [],
  };
}

describe("parseAndValidateGeminiPayload", () => {
  it("1. validates valid structured AI extraction output", () => {
    const raw = JSON.stringify({
      workloads: [makeValidWorkloadRecord()],
      clarificationMessages: [],
    });

    const result = parseAndValidateGeminiPayload(raw, {
      modelUsed: "gemini-2.5-flash",
      budgetStatus: mockBudgetStatus,
      idGenerator: () => "wl-extracted-1",
    });

    expect(result.workloads).toHaveLength(1);
    expect(result.workloads[0].id).toBe("wl-extracted-1");
    expect(result.workloads[0].values.provider).toBe("openai");
    expect(result.workloads[0].values.monthlyRequests).toBe(40000);
    expect(result.fieldProvenance["wl-extracted-1"]).toBeDefined();
  });

  it("2. rejects invalid JSON responses", () => {
    expect(() =>
      parseAndValidateGeminiPayload("{broken-json", {
        modelUsed: "gemini-2.5-flash",
        budgetStatus: mockBudgetStatus,
      })
    ).toThrow(ExtractionValidationError);
  });

  it("3. rejects payloads missing required workload schema fields", () => {
    const raw = JSON.stringify({
      workloads: [
        {
          values: {
            name: "Chatbot Only",
          },
        },
      ],
    });

    expect(() =>
      parseAndValidateGeminiPayload(raw, {
        modelUsed: "gemini-2.5-flash",
        budgetStatus: mockBudgetStatus,
      })
    ).toThrow(ExtractionValidationError);
  });

  it("4. rejects invalid provider/model combinations", () => {
    const raw = JSON.stringify({
      workloads: [
        makeValidWorkloadRecord({
          values: {
            provider: "anthropic",
            model: "gpt-4o",
          },
        }),
      ],
      clarificationMessages: [],
    });

    expect(() =>
      parseAndValidateGeminiPayload(raw, {
        modelUsed: "gemini-2.5-flash",
        budgetStatus: mockBudgetStatus,
      })
    ).toThrow(ExtractionValidationError);
  });

  it("5. rejects invalid task types", () => {
    const raw = JSON.stringify({
      workloads: [
        makeValidWorkloadRecord({
          values: {
            taskType: "video_rendering",
          },
        }),
      ],
      clarificationMessages: [],
    });

    expect(() =>
      parseAndValidateGeminiPayload(raw, {
        modelUsed: "gemini-2.5-flash",
        budgetStatus: mockBudgetStatus,
      })
    ).toThrow(ExtractionValidationError);
  });

  it("6. rejects negative monthly request counts", () => {
    const raw = JSON.stringify({
      workloads: [
        makeValidWorkloadRecord({
          values: {
            monthlyRequests: -500,
          },
        }),
      ],
      clarificationMessages: [],
    });

    expect(() =>
      parseAndValidateGeminiPayload(raw, {
        modelUsed: "gemini-2.5-flash",
        budgetStatus: mockBudgetStatus,
      })
    ).toThrow(ExtractionValidationError);
  });

  it("7. rejects percentages outside 0 to 100", () => {
    const raw = JSON.stringify({
      workloads: [
        makeValidWorkloadRecord({
          values: {
            repeatedInputPrefixPct: 140,
            batchableRequestsPct: -10,
          },
          fieldProvenance: makeProvenance({
            repeatedInputPrefixPct: { status: "provided", confidence: "high" },
            batchableRequestsPct: { status: "provided", confidence: "high" },
          }),
        }),
      ],
      clarificationMessages: [],
    });

    expect(() =>
      parseAndValidateGeminiPayload(raw, {
        modelUsed: "gemini-2.5-flash",
        budgetStatus: mockBudgetStatus,
      })
    ).toThrow(ExtractionValidationError);
  });

  it("8 & 12. identifies inferred, missing, and needs_confirmation fields across multiple workloads", () => {
    let counter = 0;
    const raw = JSON.stringify({
      workloads: [
        makeValidWorkloadRecord({
          values: {
            model: null,
          },
          fieldProvenance: makeProvenance({
            model: {
              status: "needs_confirmation",
              confidence: "low",
              reason: "User mentioned OpenAI models without specifying a model.",
            },
            taskType: {
              status: "inferred",
              confidence: "high",
              reason: "Inferred from 'customer support chatbot'.",
            },
          }),
          clarificationMessages: [
            "Please select the exact OpenAI model for Customer Support Chatbot.",
          ],
        }),
        makeValidWorkloadRecord({
          values: {
            name: "Support Ticket Classifier",
            provider: null,
            model: null,
            monthlyRequests: 200000,
            avgInputTokens: null,
            avgOutputTokens: null,
            taskType: "classification_extraction",
            qualityRequirement: "cheapest_that_works",
            repeatedInputPrefixPct: null,
            batchableRequestsPct: null,
          },
          fieldProvenance: makeProvenance({
            provider: { status: "missing", confidence: "low" },
            model: { status: "missing", confidence: "low" },
            avgInputTokens: { status: "missing", confidence: "low" },
            avgOutputTokens: { status: "missing", confidence: "low" },
            taskType: {
              status: "inferred",
              confidence: "high",
              reason: "Inferred from 'classify support tickets'.",
            },
            qualityRequirement: {
              status: "inferred",
              confidence: "medium",
              reason: 'User stated "lowest possible cost for ticket classification".',
            },
          }),
        }),
      ],
      clarificationMessages: [
        "Specify provider, model, and average tokens for Support Ticket Classifier.",
      ],
    });

    const result = parseAndValidateGeminiPayload(raw, {
      modelUsed: "gemini-2.5-flash",
      budgetStatus: mockBudgetStatus,
      idGenerator: () => `wl-${++counter}`,
    });

    expect(result.workloads).toHaveLength(2);
    expect(result.workloads[0].needsConfirmationFields).toContain("model");
    expect(result.workloads[1].missingFields).toEqual(
      expect.arrayContaining([
        "provider",
        "model",
        "avgInputTokens",
        "avgOutputTokens",
      ])
    );
    expect(result.inferredFields.length).toBeGreaterThanOrEqual(4);
    expect(result.missingFields.length).toBeGreaterThanOrEqual(6);
    expect(result.clarificationMessages).toHaveLength(2);
  });

  it("rejects inferred qualityRequirement without a supporting reason", () => {
    const raw = JSON.stringify({
      workloads: [
        makeValidWorkloadRecord({
          values: { qualityRequirement: "good_enough" },
          fieldProvenance: makeProvenance({
            qualityRequirement: {
              status: "inferred",
              confidence: "medium",
            },
          }),
        }),
      ],
      clarificationMessages: [],
    });

    expect(() =>
      parseAndValidateGeminiPayload(raw, {
        modelUsed: "gemini-2.5-flash",
        budgetStatus: mockBudgetStatus,
      })
    ).toThrow(ExtractionValidationError);
  });

  it("resets ungrounded qualityRequirement to missing when description states no quality preference", () => {
    const raw = JSON.stringify({
      workloads: [
        makeValidWorkloadRecord({
          values: { qualityRequirement: "good_enough" },
          fieldProvenance: makeProvenance({
            qualityRequirement: {
              status: "inferred",
              confidence: "medium",
              reason: "Standard customer support chatbot defaults to good enough quality.",
            },
          }),
        }),
      ],
      clarificationMessages: [],
    });

    const result = parseAndValidateGeminiPayload(raw, {
      modelUsed: "gemini-2.5-flash",
      budgetStatus: mockBudgetStatus,
      idGenerator: () => "wl-unguarded",
      sourceDescription:
        "We run a customer support chatbot using OpenAI models, handling approximately 40,000 chats per month. Our average prompt contains 2,000 input tokens and 500 output tokens.",
    });

    expect(result.workloads[0].values.qualityRequirement).toBeNull();
    expect(
      result.workloads[0].fieldProvenance.qualityRequirement.status
    ).toBe("missing");
    expect(result.workloads[0].missingFields).toContain("qualityRequirement");
    expect(result.clarificationMessages.join(" ")).toMatch(
      /quality requirement/i
    );
  });

  it("preserves qualityRequirement when explicitly supported by the user description", () => {
    const raw = JSON.stringify({
      workloads: [
        makeValidWorkloadRecord({
          values: { qualityRequirement: "cheapest_that_works" },
          fieldProvenance: makeProvenance({
            qualityRequirement: {
              status: "inferred",
              confidence: "high",
              reason: 'User stated "we want the cheapest model possible".',
            },
          }),
        }),
      ],
      clarificationMessages: [],
    });

    const result = parseAndValidateGeminiPayload(raw, {
      modelUsed: "gemini-2.5-flash",
      budgetStatus: mockBudgetStatus,
      idGenerator: () => "wl-supported",
      sourceDescription:
        "We classify 200,000 tickets per month and we want the cheapest model possible.",
    });

    expect(result.workloads[0].values.qualityRequirement).toBe(
      "cheapest_that_works"
    );
    expect(
      result.workloads[0].fieldProvenance.qualityRequirement.status
    ).toBe("inferred");
  });
});
