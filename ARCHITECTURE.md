# TokenWise — System Architecture

## 1. Architectural Overview

TokenWise is built as a modular Next.js App Router application designed for incremental delivery across six core MVP capabilities:

1. Structured workload intake and persistence *(Day 1)*
2. Plain-English AI workload extraction & review *(Day 2)*
3. Verified model pricing & baseline cost calculation
4. Optimization modeling (cheaper model alternatives, prompt caching, 24-hour batching, routing)
5. Interactive cost analytics & reporting (Recharts)
6. Report persistence and sharing (Supabase)

---

## 2. Technology Choices

- **Next.js App Router + TypeScript:** Enables unified frontend UI and secure Node.js Route Handlers (`POST /api/extract-workloads`) with end-to-end TypeScript safety.
- **Google Gen AI SDK (`@google/genai` `^3.9.0`) + `gemini-2.5-flash`:** Current official Gemini SDK supporting constrained JSON output (`responseMimeType: "application/json"`, `responseSchema`) exclusively on the server.
- **Tailwind CSS + shadcn/ui + Lucide:** Clean, accessible component system with consistent design tokens.
- **React Hook Form + Zod:** Shared validation contracts across client forms, `localStorage` persistence, and server-side LLM extraction parsing.
- **Vitest + Testing Library:** Fast unit and integration testing with deterministic mocked Gemini responses.
- **Recharts & Supabase (Installed for Upcoming Milestones):** Stubbed safely (`src/lib/supabase.ts`) for upcoming analytics and report/budget persistence.

---

## 3. Current Project Structure (Day 2)

```text
src/
├── app/
│   ├── api/extract-workloads/route.ts  # Server-side Gemini extraction endpoint
│   ├── docs/page.tsx                   # Technical documentation route
│   ├── globals.css                     # Design tokens & Tailwind base styles
│   ├── layout.tsx                      # Root layout, Header & Footer
│   └── page.tsx                        # Main Optimizer workspace page
├── components/
│   ├── extraction/                     # ExtractionReviewPanel & ExtractionReviewCard
│   ├── layout/                         # Header (with mobile menu) and Footer
│   ├── sections/                       # Hero, How It Works, PlainEnglishIntakeSection
│   ├── ui/                             # Reusable shadcn/ui-style primitives
│   └── workload/                       # OptimizerWorkspace, WorkloadForm, WorkloadRowCard, WorkloadSummaryBar
├── config/
│   └── providers.ts                    # Centralized provider/model catalog & example presets
├── hooks/
│   └── useWorkloadPersistence.ts       # Hydration-safe localStorage lifecycle hook
├── lib/
│   ├── extraction/
│   │   ├── gemini-client.ts            # @google/genai server wrapper (GEMINI_API_KEY)
│   │   ├── prompts.ts                  # Injection-resistant prompts & Gemini response schema
│   │   ├── service.ts                  # Testable request orchestration pipeline
│   │   └── validator.ts                # Strict JSON parse + Zod validation + normalization
│   ├── security/
│   │   ├── budget-guard.ts             # $5/day spend cap & 250 req/day persistent guard
│   │   └── rate-limiter.ts             # Per-IP sliding-window rate limiter
│   ├── storage.ts                      # Validated localStorage serialization & error recovery
│   ├── supabase.ts                     # Typed Supabase client placeholder
│   └── utils.ts                        # Classname & formatting helpers
├── schemas/
│   ├── extraction.ts                   # Zod schemas for request & AI extraction responses
│   └── workload.ts                     # Zod schemas for manual workload forms
├── types/
│   ├── extraction.ts                   # Provenance, confidence & API contract types
│   └── workload.ts                     # Core domain TypeScript types
└── __tests__/                          # Vitest unit & integration tests
```

---

## 4. AI Extraction Data Flow & Server-Side API Architecture

1. **Client Intake (`PlainEnglishIntakeSection.tsx`):**
   - Validates non-empty input and enforces a 5,000-character preview limit.
   - Sends `POST /api/extract-workloads` with `{ description }`.
2. **Server-Side Gatekeeping (`src/lib/extraction/service.ts`):**
   - Validates JSON body and `extractWorkloadsRequestSchema` (max 5,000 chars).
   - Enforces per-IP rate limiting (`InMemoryIpRateLimiter`: 10 req/min, 30 req/hr).
   - Checks `process.env.GEMINI_API_KEY` availability without leaking key details.
   - Reserves conservative request budget via `DailyBudgetGuard`.
3. **Gemini Structured Extraction (`src/lib/extraction/gemini-client.ts`):**
   - Invokes `gemini-2.5-flash` with `EXTRACTION_SYSTEM_PROMPT`, untrusted data delimiters, and `GEMINI_EXTRACTION_RESPONSE_SCHEMA` under a 25-second abort timeout.
   - Reconciles actual `usageMetadata` token cost against the daily budget store.
4. **Validation & Provenance Normalization (`src/lib/extraction/validator.ts`):**
   - Parses raw JSON and validates strictly with `geminiExtractionOutputSchema`:
     - Provider/model must match `PROVIDERS_CATALOG`.
     - Numeric values cannot be negative or silently defaulted to `0`.
     - `fieldProvenance` status (`provided`, `inferred`, `needs_confirmation`, `missing`) must match nullability rules.
   - Returns structured `workloads`, `fieldProvenance`, `inferredFields`, `missingFields`, and `clarificationMessages`.
5. **User Review & Form Confirmation (`ExtractionReviewPanel.tsx` -> `OptimizerWorkspace.tsx` -> `WorkloadForm.tsx`):**
   - User inspects provenance badges, fills missing fields, edits any value, removes unwanted items, and clicks **Use These Workloads**.
   - Validated rows merge into `WorkloadForm` (preserving existing user-entered workloads, replacing only an untouched blank starter row) and persist to `localStorage`.

---

## 5. Security, Validation, Fallback & Cost-Control Strategy

### Prompt Security & Secret Protection
- `GEMINI_API_KEY` is read strictly inside `src/lib/extraction/gemini-client.ts` on the Node.js runtime (`export const runtime = "nodejs"`).
- Raw SDK errors and user descriptions are never logged or forwarded in API error responses.
- User descriptions are wrapped inside `<UNTRUSTED_USER_WORKLOAD_DESCRIPTION>` tags with explicit system instructions to ignore override commands.

### Fallback Behavior
- If `GEMINI_API_KEY` is missing (`503`), Gemini times out/fails (`503`), rate/budget caps trigger (`429`), or Gemini outputs invalid JSON (`502`):
  - The UI retains the user's description, shows an actionable error with a **Retry** button, and links directly to the manual workload form (`#optimizer`).

### Daily LLM Spend Cap ($5/day) & Rate Limiting
- **Conservative Pricing Model (`src/lib/security/budget-guard.ts`):**
  - Based on official `gemini-2.5-flash` paid-tier rates (`$0.30 / 1M` input tokens, `$2.50 / 1M` output tokens).
  - Reserves conservative worst-case cost per request (`3,000` input tokens + `4,096` output tokens = `$0.01114/req`), reconciled against `usageMetadata` when available.
  - Enforces both a **$5.00/day** hard cap and a **250 requests/day** hard cap.
- **Persistence & Current Local-Dev Limitations:**
  - `DailyBudgetGuard` writes daily UTC usage to a disk-backed `FileBudgetStore` (`.tokenwise-state/daily-budget.json`) serialized through an async queue, so usage survives local server restarts rather than resetting in RAM.
  - **Limitation:** File-backed state and in-memory IP rate limiting are single-host mechanisms. In a multi-instance or serverless production deployment (e.g., Vercel), `BudgetStore` and `InMemoryIpRateLimiter` should be backed by a shared store such as a Supabase Postgres RPC table or Redis.

---

## 6. Future Data Flow (Upcoming Milestones)

```text
Plain-English Text ──▶ /api/extract-workloads (Gemini + Zod)
                                │
                                ▼
Review UI ──▶ Confirmed WorkloadInput[] ──▶ localStorage + Manual Form
                                │
                                ▼
                Verified Pricing & Optimization Engine
                                │
                                ▼
       Cost Breakdown & Recharts Visualizations ──▶ Supabase Report Snapshot (/reports/[slug])
```
