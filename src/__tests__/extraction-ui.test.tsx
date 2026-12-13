import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { OptimizerWorkspace } from "@/components/workload/OptimizerWorkspace";
import { WORKLOAD_STORAGE_KEY } from "@/lib/storage";

const mockExtractionSuccess = {
  workloads: [
    {
      id: "ext-1",
      values: {
        name: "Customer Support Chatbot",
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
          reason: "OpenAI mentioned without specific model.",
        },
        monthlyRequests: { status: "provided", confidence: "high" },
        avgInputTokens: { status: "provided", confidence: "high" },
        avgOutputTokens: { status: "provided", confidence: "high" },
        taskType: {
          status: "inferred",
          confidence: "high",
          reason: "Inferred from 'customer support chatbot'.",
        },
        qualityRequirement: {
          status: "inferred",
          confidence: "medium",
          reason: "Balanced tier assumed.",
        },
        repeatedInputPrefixPct: { status: "missing", confidence: "low" },
        batchableRequestsPct: { status: "missing", confidence: "low" },
      },
      inferredFields: [
        {
          field: "taskType",
          reason: "Inferred from 'customer support chatbot'.",
          confidence: "high",
        },
        {
          field: "qualityRequirement",
          reason: "Balanced tier assumed.",
          confidence: "medium",
        },
      ],
      missingFields: ["repeatedInputPrefixPct", "batchableRequestsPct"],
      needsConfirmationFields: ["model"],
      clarificationMessages: ["Choose the OpenAI model used by the chatbot."],
    },
    {
      id: "ext-2",
      values: {
        name: "Ticket Classifier",
        provider: null,
        model: null,
        monthlyRequests: 200000,
        avgInputTokens: null,
        avgOutputTokens: null,
        taskType: "classification_extraction",
        qualityRequirement: "cheapest_that_works",
        repeatedInputPrefixPct: 0,
        batchableRequestsPct: 0,
      },
      fieldProvenance: {
        name: { status: "provided", confidence: "high" },
        provider: { status: "missing", confidence: "low" },
        model: { status: "missing", confidence: "low" },
        monthlyRequests: { status: "provided", confidence: "high" },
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
          reason: "Cost-focused tier inferred.",
        },
        repeatedInputPrefixPct: { status: "missing", confidence: "low" },
        batchableRequestsPct: { status: "missing", confidence: "low" },
      },
      inferredFields: [],
      missingFields: ["provider", "model", "avgInputTokens", "avgOutputTokens"],
      needsConfirmationFields: [],
      clarificationMessages: [],
    },
  ],
  fieldProvenance: {},
  inferredFields: [],
  missingFields: [],
  clarificationMessages: ["Please confirm the model for Customer Support Chatbot."],
  meta: {
    modelUsed: "gemini-2.5-flash",
    extractedAt: new Date().toISOString(),
    budgetStatus: {
      remainingRequestsToday: 249,
      dailyRequestLimit: 250,
      remainingBudgetUsd: 4.99,
      dailyBudgetCapUsd: 5.0,
    },
  },
};

describe("Plain-English extraction review & optimizer sync", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("extracts workloads, shows provenance, lets user complete/remove rows, preserves existing manual rows, and persists to localStorage", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(mockExtractionSuccess), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(<OptimizerWorkspace />);

    // Enter an existing manual workload first to verify it is preserved
    fireEvent.change(screen.getByLabelText(/workload name/i), {
      target: { value: "Existing Manual Pipeline" },
    });
    fireEvent.change(screen.getByLabelText(/ai provider/i), {
      target: { value: "deepseek" },
    });
    await waitFor(() => {
      expect(screen.getByLabelText(/current ai model/i)).not.toBeDisabled();
    });
    fireEvent.change(screen.getByLabelText(/current ai model/i), {
      target: { value: "deepseek-chat" },
    });
    fireEvent.change(screen.getByLabelText(/monthly requests/i), {
      target: { value: "10000" },
    });
    fireEvent.change(screen.getByLabelText(/avg input tokens/i), {
      target: { value: "500" },
    });
    fireEvent.change(screen.getByLabelText(/avg output tokens/i), {
      target: { value: "200" },
    });

    // Trigger plain-English extraction
    fireEvent.click(
      screen.getByRole("button", { name: /insert example text/i })
    );
    fireEvent.click(
      screen.getByRole("button", { name: /extract workloads with ai/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/review extracted workloads \(2\)/i)
      ).toBeInTheDocument();
    });

    // Remove second incomplete extracted workload (#2)
    fireEvent.click(
      screen.getByRole("button", { name: /remove extracted workload 2/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/review extracted workloads \(1\)/i)
      ).toBeInTheDocument();
    });

    // Fill missing fields on extracted workload #1
    const reviewRegion = screen.getByLabelText(/extracted workloads review/i);
    expect(reviewRegion).toBeInTheDocument();

    fireEvent.change(
      document.getElementById("review-ext-1-model") as HTMLSelectElement,
      { target: { value: "gpt-4o" } }
    );
    fireEvent.change(
      document.getElementById(
        "review-ext-1-repeatedInputPrefixPct"
      ) as HTMLInputElement,
      { target: { value: "40" } }
    );
    fireEvent.change(
      document.getElementById(
        "review-ext-1-batchableRequestsPct"
      ) as HTMLInputElement,
      { target: { value: "0" } }
    );

    fireEvent.click(
      screen.getByRole("button", { name: /use these workloads/i })
    );

    await waitFor(() => {
      expect(
        screen.getByDisplayValue("Existing Manual Pipeline")
      ).toBeInTheDocument();
      expect(
        screen.getByDisplayValue("Customer Support Chatbot")
      ).toBeInTheDocument();
    });

    const storedRaw = window.localStorage.getItem(WORKLOAD_STORAGE_KEY);
    expect(storedRaw).not.toBeNull();
    expect(storedRaw).toContain("Existing Manual Pipeline");
    expect(storedRaw).toContain("Customer Support Chatbot");
  });

  it("displays an understandable fallback error and preserves user input when Gemini API fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: {
            code: "GEMINI_UNAVAILABLE",
            message:
              "Unable to reach the Gemini extraction service right now.",
          },
        }),
        {
          status: 503,
          headers: { "Content-Type": "application/json" },
        }
      )
    );

    render(<OptimizerWorkspace />);

    const textarea = screen.getByLabelText(
      /workload description/i
    ) as HTMLTextAreaElement;
    fireEvent.change(textarea, {
      target: { value: "We run 40,000 chats per month on OpenAI." },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /extract workloads with ai/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/extraction could not be completed/i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          /unable to reach the gemini extraction service right now/i
        )
      ).toBeInTheDocument();
    });

    // User's original description must remain preserved for retry
    expect(textarea.value).toBe("We run 40,000 chats per month on OpenAI.");
    expect(screen.getByRole("button", { name: /retry/i })).toBeInTheDocument();
  });

  it("blocks confirmation and requires user selection when qualityRequirement is missing", async () => {
    const missingQualityPayload = {
      ...mockExtractionSuccess,
      workloads: [
        {
          ...mockExtractionSuccess.workloads[0],
          values: {
            ...mockExtractionSuccess.workloads[0].values,
            model: "gpt-4o",
            qualityRequirement: null,
            repeatedInputPrefixPct: 25,
            batchableRequestsPct: 0,
          },
          fieldProvenance: {
            ...mockExtractionSuccess.workloads[0].fieldProvenance,
            model: { status: "provided", confidence: "high" },
            qualityRequirement: { status: "missing", confidence: "low" },
            repeatedInputPrefixPct: { status: "provided", confidence: "high" },
            batchableRequestsPct: { status: "provided", confidence: "high" },
          },
          missingFields: ["qualityRequirement"],
          needsConfirmationFields: [],
        },
      ],
    };

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(missingQualityPayload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(<OptimizerWorkspace />);

    fireEvent.change(screen.getByLabelText(/workload description/i), {
      target: {
        value:
          "We run 40,000 chats per month on OpenAI gpt-4o with 2,000 input tokens and 500 output tokens.",
      },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /extract workloads with ai/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/review extracted workloads \(1\)/i)
      ).toBeInTheDocument();
    });

    // Attempting to confirm without choosing qualityRequirement must NOT silently default
    fireEvent.click(
      screen.getByRole("button", { name: /use these workloads/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/please select a quality requirement before confirming/i)
      ).toBeInTheDocument();
    });

    // Now select quality requirement explicitly
    fireEvent.change(
      document.getElementById(
        "review-ext-1-qualityRequirement"
      ) as HTMLSelectElement,
      { target: { value: "must_stay_frontier" } }
    );

    fireEvent.click(
      screen.getByRole("button", { name: /use these workloads/i })
    );

    await waitFor(() => {
      expect(
        screen.getByDisplayValue("Customer Support Chatbot")
      ).toBeInTheDocument();
    });

    const storedRaw = window.localStorage.getItem(WORKLOAD_STORAGE_KEY);
    expect(storedRaw).toContain("must_stay_frontier");
  });
});
