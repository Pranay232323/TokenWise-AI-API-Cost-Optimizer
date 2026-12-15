# TokenWise — AI API Cost Optimizer

**Tagline:** *Understand your AI spending. Optimize every token.*

TokenWise is a SaaS web application that helps developers, startups, and engineering teams analyze their LLM API usage, understand workload economics, and discover cost optimization opportunities across providers, caching, batching, and model routing.

---

## Current Implementation Status

**Current Milestone:** Day 4 — Results Dashboard & Visualizations

### Completed (Day 1 + Day 2 + Day 3 + Day 4)
- Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui foundation
- Responsive SaaS layout (Header with mobile navigation, Hero, Workload Optimizer, Plain-English AI Intake & Review, Results Dashboard & Visualizations, How It Works, and `/docs` Documentation page)
- Centralized provider/model catalog supporting OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq, Together AI, Self-Hosted (infra excluded), and legacy generic open-weight entries
- Multi-row interactive workload input form with React Hook Form + Zod validation + hydration-safe `localStorage` persistence
- **Server-side Gemini AI Extraction (`POST /api/extract-workloads`):**
  - Powered by `@google/genai` (`^3.9.0`) using `gemini-2.5-flash` with structured JSON schema decoding and transient retry handling
  - Prompt-injection-resistant prompt engineering (`PROMPTS.md`), strict Zod validation, provenance tracking, and no invented `qualityRequirement` defaults
  - Server-side security & cost controls: 5,000-character max input, per-IP rate limiting, 250 requests/day cap, and a conservative `$5/day` LLM spend guard
- **Versioned Verified Pricing Catalog (`src/config/pricing-catalog.ts`):**
  - Catalog version `2026-12-14.2` (last verified `2026-12-14`), USD per 1M tokens
  - Official sources documented per model; unverified, retired, or enterprise-only models explicitly marked `unknown` or `unavailable`; self-hosted models marked `not_applicable`
- **Deterministic Cost & Optimization Engine (`src/lib/calculator/`):**
  - Exact `BigInt` scaled decimal arithmetic (`precision.ts`) with rounding only at display time
  - Per-workload and portfolio monthly/annual USD baseline calculations
  - Prompt caching savings (only where verified cached input pricing exists; never discounts output)
  - Batch processing savings (only where verified batch rates exist; never assumes a generic 50% discount)
  - Ordered non-double-counting combined optimization pipeline
  - Independent alternative model comparison respecting task compatibility and quality requirements, with explicit evaluation caveats
- **Results Dashboard & Visualizations (`src/components/dashboard/`, `src/lib/dashboard/transformers.ts`):**
  - Overview KPI cards with explicit **Partial Estimate** labeling when unpriced workloads exist
  - Sortable responsive workload breakdown table (desktop table + mobile card list) with pricing statuses and top-spend indicator
  - Recharts visualizations: Spending Distribution by Workload (`BarChart`), Input vs. Output Cost Breakdown (`PieChart`), and Provider & Model Spending Comparison (`BarChart`)
  - Monthly / Annual view toggle, **Edit Workloads** navigation, and dedicated Optimization Opportunities panel separating standalone opportunities, combined non-double-counted savings, and separate model-replacement comparisons
- Vitest unit and integration test suite

### Upcoming Work
- **Day 5+:** Report export and Supabase-backed report persistence & shareable links

---

## Official Pricing Sources & Verification

- **OpenAI:** `https://developers.openai.com/api/docs/pricing`
- **Anthropic:** `https://docs.anthropic.com/en/docs/about-claude/pricing`
- **Google Gemini:** `https://ai.google.dev/gemini-api/docs/pricing`
- **Mistral:** `https://docs.mistral.ai/inference/pricing`
- **DeepSeek:** `https://www.deepseek.com/en/platform/`
- **Groq:** `https://console.groq.com/docs/models`
- **Together AI:** `https://www.together.ai/pricing`

**Last Verified Date:** `2026-12-14` (`catalogVersion: 2026-12-14.2`).

---

## Deterministic Calculation Formulas

- `monthlyInputTokens = monthlyRequests × avgInputTokens`
- `monthlyOutputTokens = monthlyRequests × avgOutputTokens`
- `monthlyInputCost = (monthlyInputTokens / 1,000,000) × inputPricePer1M`
- `monthlyOutputCost = (monthlyOutputTokens / 1,000,000) × outputPricePer1M`
- `monthlyTotalCost = monthlyInputCost + monthlyOutputCost`
- `annualTotalCost = monthlyTotalCost × 12`
- **Prompt Caching (when verified):**
  - `cachedInputTokens = monthlyInputTokens × (repeatedInputPrefixPct / 100)`
  - `uncachedInputTokens = monthlyInputTokens - cachedInputTokens`
  - `totalInputCost = (cachedInputTokens / 1M × cachedInputPricePer1M) + (uncachedInputTokens / 1M × inputPricePer1M)`
- **Batch Processing (when verified):**
  - `batchShare = batchableRequestsPct / 100` applied separately to input and output tokens at verified `batchInputPricePer1M` / `batchOutputPricePer1M`.
- **Combined Non-Double-Counting Pipeline:**
  1. Apply prompt caching to repeated input prefix tokens.
  2. Apply batch pricing only to the remaining uncached input tokens and batchable output tokens.
- **Missing / Unknown / Self-Hosted Pricing:**
  - Never assumed to be `$0`. Displays `Pricing unavailable` (or `API Pricing N/A (Self-Hosted)`) and excludes those workloads from combined dollar sums with a partial-pricing warning.

---

## Technology Stack

- **Framework:** Next.js (App Router)
- **Language:** TypeScript (strict mode)
- **Styling & UI:** Tailwind CSS, shadcn/ui primitives, Lucide icons
- **AI Integration:** Google Gen AI SDK (`@google/genai`), `gemini-2.5-flash` (extraction only; never used for pricing math)
- **Forms & Validation:** React Hook Form, `@hookform/resolvers`, Zod
- **Testing:** Vitest, Testing Library (`@testing-library/react`, `@testing-library/jest-dom`), jsdom
- **Planned Integrations:** Recharts (Day 4+ analytics), Supabase (report storage & sharing)

---

## Environment Variables

Create a `.env.local` file in the project root (see `.env.example`):

```env
# Required for Day 2 AI plain-English workload extraction (server-side only)
GEMINI_API_KEY=your_google_gemini_api_key_here

# Future backend & shared persistence integrations
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

---

## Installation and Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure `.env.local` with your `GEMINI_API_KEY` (optional for manual entry and cost calculations).
3. Run the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

### Available Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Build the production bundle
- `npm run start` — Start the production server
- `npm run typecheck` — Run TypeScript compiler checks (`tsc --noEmit`)
- `npm run lint` — Run ESLint checks
- `npm test` — Run the Vitest test suite
