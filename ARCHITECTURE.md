# TokenWise — System Architecture

## 1. Architectural Overview

TokenWise is built as a modular Next.js App Router application designed for incremental delivery across the MVP milestones:

1. Structured workload intake and persistence *(Day 1)*
2. Plain-English AI workload extraction & review *(Day 2)*
3. Verified model pricing catalog & deterministic cost/optimization engine *(Day 3)*
4. Results dashboard, spending breakdown & Recharts visualizations *(Day 4)*
5. Report persistence and sharing (Supabase — Upcoming)

---

## 2. Technology Choices

- **Next.js App Router + TypeScript:** Unified frontend UI and Node.js API routes (`POST /api/extract-workloads`).
- **Google Gen AI SDK (`@google/genai` `^3.9.0`) + `gemini-2.5-flash`:** Used strictly for natural-language workload extraction; never used for cost calculation or model ranking.
- **Deterministic TypeScript Cost Engine (`src/lib/calculator/`):** Pure, side-effect-free calculation layer backed by `BigInt` scaled decimal math (`10^-12` internal scale) so IEEE-754 floating-point drift and premature rounding are eliminated.
- **Recharts (`^2.15.3`):** Responsive client-side charts driven strictly by pure transformer functions (`src/lib/dashboard/transformers.ts`) consuming `PortfolioCostSummary` from the Day 3 engine.
- **Tailwind CSS + shadcn/ui + Lucide:** Consistent SaaS UI primitives.
- **React Hook Form + Zod:** Shared validation contracts across forms, `localStorage`, and API responses.
- **Vitest + Testing Library:** Automated unit and integration tests using fixed deterministic pricing fixtures.

---

## 3. Current Project Structure (Day 4)

```text
src/
├── app/
│   ├── api/extract-workloads/route.ts  # Server-side Gemini extraction endpoint
│   ├── docs/page.tsx                   # Technical documentation route
│   ├── globals.css                     # Design tokens & Tailwind base styles
│   ├── layout.tsx                      # Root layout, Header & Footer
│   └── page.tsx                        # Main Optimizer workspace page
├── components/
│   ├── cost/CostAnalysisSection.tsx    # Delegates to ResultsDashboard (compat wrapper)
│   ├── dashboard/
│   │   ├── OptimizationOpportunitiesPanel.tsx  # Caching, batching, combined & alternative views
│   │   ├── OverviewKpiCards.tsx                # Monthly/Annual KPIs + partial pricing banner
│   │   ├── ResultsDashboard.tsx                # Dashboard orchestrator, period toggle, empty state
│   │   ├── SpendingChartsGrid.tsx              # Recharts bar & donut charts + empty states
│   │   └── WorkloadCostTable.tsx               # Sortable desktop table + mobile card list
│   ├── extraction/                     # ExtractionReviewPanel & ExtractionReviewCard
│   ├── layout/                         # Header (with mobile menu) and Footer
│   ├── sections/                       # Hero, How It Works, PlainEnglishIntakeSection
│   ├── ui/                             # Reusable shadcn/ui-style primitives
│   └── workload/                       # OptimizerWorkspace, WorkloadForm, WorkloadRowCard, WorkloadSummaryBar
├── config/
│   ├── pricing-catalog.ts              # Versioned verified pricing records & official source metadata
│   └── providers.ts                    # Centralized provider/model catalog & example presets
├── hooks/
│   └── useWorkloadPersistence.ts       # Hydration-safe localStorage lifecycle hook
├── lib/
│   ├── calculator/
│   │   ├── cost-engine.ts              # Baseline, caching, batch, combined & alternative comparisons
│   │   └── precision.ts                # BigInt scaled decimal arithmetic & USD formatting
│   ├── dashboard/
│   │   └── transformers.ts             # Pure chart, table, KPI & optimization view-model transformers
│   ├── extraction/                     # Gemini client, prompts, service, validator
│   ├── security/                       # Daily $5 budget guard & per-IP rate limiter
│   ├── storage.ts                      # Validated localStorage serialization & error recovery
│   ├── supabase.ts                     # Typed Supabase client placeholder
│   └── utils.ts                        # Classname & formatting helpers
├── schemas/                            # Zod schemas for workloads & AI extraction
├── types/                              # Domain, extraction, and pricing TypeScript contracts
└── __tests__/                          # Vitest unit & integration tests
```

---

## 4. Dashboard Data Flow & Transformations (Day 4)

All dashboard metrics and visualizations consume the single source of truth from `calculatePortfolioCost` (`src/lib/calculator/cost-engine.ts`) via pure functions in `src/lib/dashboard/transformers.ts` — **no chart or UI component performs independent price calculations**:

1. **Overview KPIs (`buildDashboardOverviewMetrics`):**
   - Uses `portfolio.totalMonthlyBaselineUsd`, `portfolio.totalAnnualBaselineUsd`, `portfolio.calculatedCount`, and `unavailableCount + invalidCount`.
   - Labels portfolio totals **(Partial Estimate)** whenever `hasPartialPricingWarning` is true and never substitutes `$0` for unpriced workloads.
2. **Workload Table (`buildWorkloadTableRows`):**
   - Joins `monthlyRequests` from validated inputs with each `WorkloadCostAnalysis` record.
   - Computes share of priced spend only over priced workloads (`null` for unavailable rows).
   - Sorts priced rows ascending/descending by `monthlyCostUsd` while keeping unpriced rows deterministically at the bottom.
3. **Charts (`buildSpendingDistributionData`, `buildInputOutputSplitData`, `buildProviderModelComparisonData`):**
   - **Spending by Workload:** Filters strictly to `status === "calculated"` workloads (never plots unknown-price workloads as `$0`).
   - **Input vs. Output Split:** Reads `totalMonthlyInputUsd` and `totalMonthlyOutputUsd` from `PortfolioCostSummary` and scales cleanly by `12` using `BigInt` math when viewing Annual totals.
   - **Provider & Model Comparison:** Aggregates only `calculated` workloads grouped by `providerId:modelId`.
4. **Optimization Presentation (`buildOptimizationSummaries`):**
   - Displays standalone Prompt Caching, standalone Batch Processing, ordered Combined Optimization (non-double-counted), and separate Alternative Model Comparisons with source links and evaluation caveats.

---

## 5. Pricing Catalog, Integrity & Known Limitations

- **Versioned Catalog (`2026-12-14.2`):** Static verified snapshot as of `2026-12-14` (`USD` per `1M` tokens). Deprecated models (`gpt-4o`, `gpt-4o-mini`, `o3-mini`, `gemini-2.5-flash-lite`) are excluded from active model recommendations.
- **Unknown / Unavailable / Self-Hosted:** Never assumed `$0`; displayed as `Pricing unavailable` or `API Pricing N/A (Self-Hosted)` and excluded from chart series and portfolio dollar sums.
- **Excluded Variable Fees:** Anthropic TTL cache-write fees, Gemini hourly cache storage fees, DeepSeek off-peak UTC detection (uses conservative peak rates), and Mistral `+10%` regional US/EU surcharges are excluded and disclosed in the UI.
- **Currency:** USD only until a verified FX feed is integrated.

---

## 6. AI Extraction & Security Architecture (Day 2)

- `POST /api/extract-workloads` uses `gemini-2.5-flash` (`@google/genai`) with untrusted data delimiters, strict Zod validation, anti-default `qualityRequirement` guarding, per-IP rate limiting (`10/min`, `30/hr`), `5,000`-char max input, and a disk-backed `$5/day` (`250 req/day`) spend guard.
