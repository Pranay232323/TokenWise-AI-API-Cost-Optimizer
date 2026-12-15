import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { ResultsDashboard } from "@/components/dashboard/ResultsDashboard";
import type { WorkloadInput } from "@/types/workload";

const chatbotWorkload: WorkloadInput = {
  id: "dash-wl-1",
  name: "Support Assistant",
  provider: "openai",
  model: "gpt-4o",
  monthlyRequests: 40000,
  avgInputTokens: 2000,
  avgOutputTokens: 500,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedInputPrefixPct: 50,
  batchableRequestsPct: 100,
}; // $200 in + $200 out = $400/mo ($4,800/yr); caching saves $50; combined saves $200

const geminiWorkload: WorkloadInput = {
  id: "dash-wl-2",
  name: "Ticket Classifier",
  provider: "google_gemini",
  model: "gemini-2.5-flash",
  monthlyRequests: 200000,
  avgInputTokens: 500,
  avgOutputTokens: 100,
  taskType: "classification_extraction",
  qualityRequirement: "cheapest_that_works",
  repeatedInputPrefixPct: 0,
  batchableRequestsPct: 50,
}; // 100M * 0.30 + 20M * 2.50 = $30 + $50 = $80/mo ($960/yr)

const groqUnknownWorkload: WorkloadInput = {
  id: "dash-wl-3",
  name: "Groq Unconfirmed Model",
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

describe("ResultsDashboard UI", () => {
  it("renders a useful empty state when no valid workloads exist", () => {
    render(<ResultsDashboard workloads={[]} />);

    expect(
      screen.getByText(/estimated api spend & results dashboard \(usd\)/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /configure workloads/i })
    ).toHaveAttribute("href", "#optimizer");
  });

  it("renders KPI cards, charts, workload table, sorting, billing period toggle, and optimization details", () => {
    render(
      <ResultsDashboard
        workloads={[geminiWorkload, chatbotWorkload, groqUnknownWorkload]}
      />
    );

    // Partial estimate warning and KPI totals ($400 + $80 = $480/mo, $5,760/yr)
    expect(
      screen.getByText(/est\. monthly spending \(partial estimate\)/i)
    ).toBeInTheDocument();
    expect(screen.getAllByText(/\$480\.00/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/\$5,760\.00/).length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByText(/1 workload has unavailable, unknown, or self-hosted pricing/i)
    ).toBeInTheDocument();

    // Accessible chart regions present
    expect(
      screen.getByRole("img", { name: /estimated spending by workload/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /input versus output token spending/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /comparing spending by provider and model/i })
    ).toBeInTheDocument();

    // Desktop table sort order check: Support Assistant ($400) before Ticket Classifier ($80) before Groq (unavailable)
    const table = screen.getByRole("table");
    const rowsBeforeSort = within(table).getAllByRole("row");
    expect(within(rowsBeforeSort[1]).getByText("Support Assistant")).toBeInTheDocument();
    expect(within(rowsBeforeSort[2]).getByText("Ticket Classifier")).toBeInTheDocument();
    expect(within(rowsBeforeSort[3]).getByText("Groq Unconfirmed Model")).toBeInTheDocument();
    expect(within(rowsBeforeSort[3]).getAllByText(/pricing unavailable/i).length).toBeGreaterThanOrEqual(1);

    // Toggle sort to lowest first -> Ticket Classifier ($80) moves above Support Assistant ($400), Groq stays at bottom
    fireEvent.click(
      screen.getByRole("button", { name: /sort workloads by monthly cost/i })
    );
    const rowsAfterSort = within(table).getAllByRole("row");
    expect(within(rowsAfterSort[1]).getByText("Ticket Classifier")).toBeInTheDocument();
    expect(within(rowsAfterSort[2]).getByText("Support Assistant")).toBeInTheDocument();
    expect(within(rowsAfterSort[3]).getByText("Groq Unconfirmed Model")).toBeInTheDocument();

    // Toggle billing period to Annual
    fireEvent.click(screen.getByRole("button", { name: /^annual$/i }));
    expect(
      screen.getByText(/est\. annual spending \(partial estimate\)/i)
    ).toBeInTheDocument();

    // Optimization section preserves no-double-counting and evaluation caveats
    expect(screen.getAllByText(/combined scenario/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/cache-write fees excluded:/i)).toBeInTheDocument();
    expect(
      screen.getByText(/optimization savings cannot be calculated because verified pricing is unavailable/i)
    ).toBeInTheDocument();
  });

  it("renders chart empty states gracefully when only unpriced workloads exist", () => {
    render(<ResultsDashboard workloads={[groqUnknownWorkload]} />);

    expect(
      screen.getByText(/no workloads with verified pricing and positive spend are available to chart/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/input vs\. output breakdown appears once at least one priced workload/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/no priced provider\/model groups with positive spend/i)
    ).toBeInTheDocument();
  });
});
