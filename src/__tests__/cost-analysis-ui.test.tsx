import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { CostAnalysisSection } from "@/components/cost/CostAnalysisSection";
import type { WorkloadInput } from "@/types/workload";

const verifiedWorkload: WorkloadInput = {
  id: "ui-wl-1",
  name: "Support Assistant",
  provider: "openai",
  model: "gpt-4o",
  monthlyRequests: 40000,
  avgInputTokens: 2000,
  avgOutputTokens: 500,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedInputPrefixPct: 50,
  batchableRequestsPct: 0,
};

const selfHostedWorkload: WorkloadInput = {
  id: "ui-wl-2",
  name: "Private Cluster Model",
  provider: "self_hosted",
  model: "self-hosted-custom",
  monthlyRequests: 10000,
  avgInputTokens: 1000,
  avgOutputTokens: 200,
  taskType: "rag_qa",
  qualityRequirement: "good_enough",
  repeatedInputPrefixPct: 0,
  batchableRequestsPct: 0,
};

const unknownPricingWorkload: WorkloadInput = {
  id: "ui-wl-3",
  name: "Groq Enterprise Llama",
  provider: "groq",
  model: "llama-3.3-70b-versatile",
  monthlyRequests: 50000,
  avgInputTokens: 500,
  avgOutputTokens: 100,
  taskType: "classification_extraction",
  qualityRequirement: "cheapest_that_works",
  repeatedInputPrefixPct: 0,
  batchableRequestsPct: 0,
};

const groqGptOssWorkload: WorkloadInput = {
  id: "ui-wl-4",
  name: "Groq GPT-OSS 120B",
  provider: "groq",
  model: "openai/gpt-oss-120b",
  monthlyRequests: 25000,
  avgInputTokens: 800,
  avgOutputTokens: 200,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedInputPrefixPct: 0,
  batchableRequestsPct: 0,
};

describe("CostAnalysisSection UI", () => {
  it("renders USD baseline, caching savings, alternatives, limitation disclosures, and unknown/self-hosted warnings accurately", () => {
    render(
      <CostAnalysisSection
        workloads={[
          verifiedWorkload,
          selfHostedWorkload,
          unknownPricingWorkload,
          groqGptOssWorkload,
        ]}
      />
    );

    // Verified workload:
    // 40,000 * 2,000 = 80M in @ $2.50 = $200.00
    // 40,000 * 500 = 20M out @ $10.00 = $200.00
    // Baseline = $400.00/mo, $4,800.00/yr
    expect(screen.getByText(/estimated api cost summary \(usd\)/i)).toBeInTheDocument();
    expect(screen.getAllByText(/\$400\.00/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/\$4,800\.00/).length).toBeGreaterThanOrEqual(1);

    // Prompt caching 50% on gpt-4o -> saves $50.00
    expect(screen.getAllByText(/\$50\.00/).length).toBeGreaterThanOrEqual(1);

    // Self-hosted & Unknown pricing badges (including Groq GPT-OSS)
    expect(
      screen.getAllByText(/api pricing n\/a \(self-hosted\)/i).length
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/pricing unavailable/i).length).toBeGreaterThanOrEqual(2);
    expect(
      screen.getByText(/3 workloads have unavailable, unknown, or self-hosted pricing/i)
    ).toBeInTheDocument();

    // Pricing limitation disclosures
    expect(screen.getByText(/cache-write fees excluded:/i)).toBeInTheDocument();
    expect(screen.getByText(/gemini cache storage excluded:/i)).toBeInTheDocument();
    expect(screen.getByText(/deepseek peak pricing used:/i)).toBeInTheDocument();
    expect(screen.getByText(/mistral regional surcharges excluded:/i)).toBeInTheDocument();
  });
});
