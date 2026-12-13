import { describe, expect, it } from "vitest";
import { GeminiServiceError } from "@/lib/extraction/gemini-client";
import { processExtractWorkloadsRequest } from "@/lib/extraction/service";
import {
  DailyBudgetGuard,
  type BudgetStore,
  type DailyBudgetRecord,
} from "@/lib/security/budget-guard";
import { InMemoryIpRateLimiter } from "@/lib/security/rate-limiter";
import { EXTRACTION_MAX_INPUT_LENGTH } from "@/types/extraction";

class InMemoryBudgetStore implements BudgetStore {
  private readonly records = new Map<string, DailyBudgetRecord>();

  async readDay(dateUtc: string): Promise<DailyBudgetRecord> {
    return (
      this.records.get(dateUtc) ?? {
        dateUtc,
        requestCount: 0,
        spentUsd: 0,
      }
    );
  }

  async writeDay(record: DailyBudgetRecord): Promise<void> {
    this.records.set(record.dateUtc, record);
  }
}

function makeDeps(overrides?: {
  rawText?: string;
  shouldThrow?: Error;
  maxRequests?: number;
  capUsd?: number;
  rateLimitPerMin?: number;
}) {
  const rateLimiter = new InMemoryIpRateLimiter({
    maxRequestsPerMinute: overrides?.rateLimitPerMin ?? 10,
    maxRequestsPerHour: 30,
  });
  const budgetGuard = new DailyBudgetGuard({
    store: new InMemoryBudgetStore(),
    maxRequests: overrides?.maxRequests ?? 250,
    capUsd: overrides?.capUsd ?? 5.0,
  });

  return {
    rateLimiter,
    budgetGuard,
    isApiKeyConfigured: () => true,
    idGenerator: () => "wl-1",
    callGemini: async () => {
      if (overrides?.shouldThrow) {
        throw overrides.shouldThrow;
      }
      return {
        rawText:
          overrides?.rawText ??
          JSON.stringify({
            workloads: [
              {
                values: {
                  name: "Support Bot",
                  provider: "openai",
                  model: null,
                  monthlyRequests: 40000,
                  avgInputTokens: 2000,
                  avgOutputTokens: 500,
                  taskType: "chat",
                  qualityRequirement: "good_enough",
                  repeatedInputPrefixPct: null,
                  batchableRequestsPct: null,
                },
                fieldProvenance: {
                  name: { status: "provided", confidence: "high" },
                  provider: { status: "provided", confidence: "high" },
                  model: {
                    status: "needs_confirmation",
                    confidence: "low",
                    reason: "OpenAI model not specified.",
                  },
                  monthlyRequests: { status: "provided", confidence: "high" },
                  avgInputTokens: { status: "provided", confidence: "high" },
                  avgOutputTokens: { status: "provided", confidence: "high" },
                  taskType: {
                    status: "inferred",
                    confidence: "high",
                    reason: "Inferred from support chatbot.",
                  },
                  qualityRequirement: {
                    status: "inferred",
                    confidence: "medium",
                    reason: "Balanced default inferred for support chat.",
                  },
                  repeatedInputPrefixPct: { status: "missing", confidence: "low" },
                  batchableRequestsPct: { status: "missing", confidence: "low" },
                },
                clarificationMessages: ["Please select an OpenAI model."],
              },
            ],
            clarificationMessages: [],
          }),
        modelUsed: "gemini-2.5-flash",
        usageTokens: {
          promptTokens: 600,
          candidatesTokens: 350,
          totalTokens: 950,
        },
      };
    },
  };
}

describe("processExtractWorkloadsRequest API service", () => {
  it("9. rejects empty workload descriptions with 400 INVALID_REQUEST", async () => {
    const result = await processExtractWorkloadsRequest(
      { description: "   " },
      new Headers(),
      makeDeps()
    );

    expect(result.status).toBe(400);
    expect("error" in result.body && result.body.error.code).toBe(
      "INVALID_REQUEST"
    );
  });

  it("10. rejects descriptions exceeding 5,000 characters with 400 INPUT_TOO_LONG", async () => {
    const longDescription = "a".repeat(EXTRACTION_MAX_INPUT_LENGTH + 1);
    const result = await processExtractWorkloadsRequest(
      { description: longDescription },
      new Headers(),
      makeDeps()
    );

    expect(result.status).toBe(400);
    expect("error" in result.body && result.body.error.code).toBe(
      "INPUT_TOO_LONG"
    );
  });

  it("11. returns safe fallback error when Gemini API fails without exposing secrets", async () => {
    const result = await processExtractWorkloadsRequest(
      { description: "We handle 40,000 support chats per month on OpenAI." },
      new Headers(),
      makeDeps({
        shouldThrow: new GeminiServiceError(
          "Unable to reach the Gemini extraction service right now."
        ),
      })
    );

    expect(result.status).toBe(503);
    expect("error" in result.body && result.body.error.code).toBe(
      "GEMINI_UNAVAILABLE"
    );
    expect(JSON.stringify(result.body)).not.toContain("GEMINI_API_KEY");
  });

  it("returns 502 EXTRACTION_VALIDATION_FAILED when mocked Gemini returns invalid JSON", async () => {
    const result = await processExtractWorkloadsRequest(
      { description: "We handle 40,000 support chats per month." },
      new Headers(),
      makeDeps({
        rawText: "not json at all",
      })
    );

    expect(result.status).toBe(502);
    expect("error" in result.body && result.body.error.code).toBe(
      "EXTRACTION_VALIDATION_FAILED"
    );
  });

  it("enforces per-IP rate limiting with 429 and Retry-After header", async () => {
    const deps = makeDeps({ rateLimitPerMin: 1 });
    const headers = new Headers({ "x-forwarded-for": "203.0.113.10" });

    const first = await processExtractWorkloadsRequest(
      { description: "40,000 chats per month on OpenAI" },
      headers,
      deps
    );
    expect(first.status).toBe(200);

    const second = await processExtractWorkloadsRequest(
      { description: "40,000 chats per month on OpenAI" },
      headers,
      deps
    );
    expect(second.status).toBe(429);
    expect(second.headers?.["Retry-After"]).toBeDefined();
    expect("error" in second.body && second.body.error.code).toBe(
      "RATE_LIMITED"
    );
  });

  it("stops requests when daily spending cap or daily request cap is reached", async () => {
    const deps = makeDeps({ maxRequests: 1, capUsd: 5.0 });
    const headers = new Headers({ "x-forwarded-for": "203.0.113.20" });

    const first = await processExtractWorkloadsRequest(
      { description: "40,000 chats per month on OpenAI" },
      headers,
      deps
    );
    expect(first.status).toBe(200);

    const second = await processExtractWorkloadsRequest(
      { description: "200,000 ticket classifications per month" },
      headers,
      deps
    );
    expect(second.status).toBe(429);
    expect("error" in second.body && second.body.error.code).toBe(
      "BUDGET_EXCEEDED"
    );
  });

  it("strips hallucinated qualityRequirement defaults when user gives no quality preference", async () => {
    const result = await processExtractWorkloadsRequest(
      {
        description:
          "We run a customer support chatbot using OpenAI models, handling 40,000 chats per month with 2,000 input tokens and 500 output tokens.",
      },
      new Headers(),
      makeDeps()
    );

    expect(result.status).toBe(200);
    if ("workloads" in result.body) {
      expect(result.body.workloads[0].values.qualityRequirement).toBeNull();
      expect(
        result.body.workloads[0].fieldProvenance.qualityRequirement.status
      ).toBe("missing");
      expect(result.body.workloads[0].missingFields).toContain(
        "qualityRequirement"
      );
    }
  });
});
