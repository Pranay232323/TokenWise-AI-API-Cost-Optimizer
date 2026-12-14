# TokenWise — System Architecture

## 1. Architectural Overview

TokenWise is built as a modular Next.js App Router application designed for incremental delivery across six core MVP capabilities:

1. Structured workload intake and persistence *(Day 1)*
2. Plain-English AI workload extraction & review *(Day 2)*
3. Verified model pricing catalog & deterministic cost/optimization engine *(Day 3)*
4. Interactive cost analytics & reporting (Recharts — Day 4+)
5. Report persistence and sharing (Supabase — Upcoming)

---

## 2. Technology Choices

- **Next.js App Router + TypeScript:** Unified frontend UI and Node.js API routes (`POST /api/extract-workloads`).
- **Google Gen AI SDK (`@google/genai` `^3.9.0`) + `gemini-2.5-flash`:** Used strictly for natural-language workload extraction; never used for cost calculation or model ranking.
- **Deterministic TypeScript Cost Engine (`src/lib/calculator/`):** Pure, side-effect-free calculation layer backed by `BigInt` scaled decimal math (`10^-12` internal scale) so IEEE-754 floating-point drift and premature rounding are eliminated.
- **Tailwind CSS + shadcn/ui + Lucide:** Consistent SaaS UI primitives.
- **React Hook Form + Zod:** Shared validation contracts across forms, `localStorage`, and API responses.
- **Vitest + Testing Library:** Automated unit and integration tests using fixed deterministic pricing fixtures.

---

## 3. Current Project Structure (Day 3)

```text
src/
├── app/
│   ├── api/extract-workloads/route.ts  # Server-side Gemini extraction endpoint
│   ├── docs/page.tsx                   # Technical documentation route
│   ├── globals.css                     # Design tokens & Tailwind base styles
│   ├── layout.tsx                      # Root layout, Header & Footer
│   └── page.tsx                        # Main Optimizer workspace page
├── components/
│   ├── cost/CostAnalysisSection.tsx    # Deterministic USD cost & optimization summary UI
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

## 4. Pricing Catalog & Cost Engine Architecture

### Versioned Pricing Catalog (`src/config/pricing-catalog.ts`)
- Each `ModelPricingRecord` captures `providerId`, `modelId`, `displayName`, `inputPricePer1M`, `outputPricePer1M`, optional `cachedInputPricePer1M`, `batchInputPricePer1M`, `batchOutputPricePer1M`, `currency` (`"USD"`), `pricingUnit` (`"per_1M_tokens"`), `effectiveDate`, `lastVerifiedDate`, `officialSourceUrl`, `availabilityStatus`, `pricingStatus` (`"verified" | "unavailable" | "unknown" | "not_applicable"`), `qualityTier`, and `supportedTaskTypes`.
- Updating model prices requires editing only `src/config/pricing-catalog.ts` without modifying calculation logic.

### Unknown / Missing / Self-Hosted Behavior
- Deprecated, enterprise-only (`Contact Sales`), unconfirmed-tier, or unrecognized models have `null` rates and `pricingStatus` of `"unavailable"` or `"unknown"`.
- Self-hosted deployments (`self_hosted`) have `pricingStatus: "not_applicable"` with explicit notice that GPU/infrastructure hosting costs are excluded.
- The engine **never** substitutes `$0` for unknown pricing; such workloads are excluded from portfolio dollar sums and trigger an explicit partial-pricing warning.

### Ordered Non-Double-Counting Optimization Pipeline
1. **Baseline:** `monthlyInputTokens × inputPrice + monthlyOutputTokens × outputPrice`
2. **Prompt Caching (Step 1):** Applies `cachedInputPricePer1M` (when verified) only to `repeatedInputPrefixPct` of input tokens; output tokens are untouched.
3. **Batch Processing (Step 2):** Applies `batchInputPricePer1M` and `batchOutputPricePer1M` (when verified) only to `batchableRequestsPct` of the **remaining uncached input tokens** and batchable output tokens, preventing stacked double-counting on already-cached tokens.
4. **Alternative Model Comparison (Independent):** Evaluated strictly against the baseline cost and never summed with caching/batching savings on the original model. Quality compatibility uses curated catalog tiers (`frontier`, `balanced`, `economy`) and always labels cheaper candidates as requiring prompt/benchmark evaluation.

### Current Limitations
- **Static Snapshot:** Catalog prices reflect verified published documentation as of `2026-12-14` and do not live-scrape provider pages.
- **Tiered Context & Time-of-Day Modifiers:** For models with >200K context tiers (`gemini-2.5-pro`, `claude-sonnet-4`) or peak/off-peak windows (`deepseek-flash`, `deepseek-v4-pro`), conservative standard/peak rates are used and documented in `tieredPricingNote`.
- **Cache Write & Storage Fees:** Prompt caching estimates model cache read savings on repeated prefixes; provider-specific cache write surcharges and hourly storage fees (e.g., Anthropic 5-min TTL writes, Gemini context storage) are noted as excluded.
- **Currency:** USD only until a verified exchange-rate source is integrated.

---

## 5. AI Extraction & Security Architecture (Day 2)

- `POST /api/extract-workloads` uses `gemini-2.5-flash` (`@google/genai`) with untrusted data delimiters, strict Zod validation, anti-default `qualityRequirement` guarding, per-IP rate limiting (`10/min`, `30/hr`), `5,000`-char max input, and a disk-backed `$5/day` (`250 req/day`) spend guard.
- **Multi-Instance Note:** Local `FileBudgetStore` and `InMemoryIpRateLimiter` are single-host mechanisms intended to be swapped for Supabase/Redis in multi-instance production deployments.
