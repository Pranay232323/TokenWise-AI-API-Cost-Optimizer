# TokenWise — System Architecture

## 1. Architectural Overview

TokenWise is built as a modular Next.js App Router application designed for incremental delivery across six core MVP capabilities:

1. Structured workload intake and persistence *(Day 1)*
2. Plain-English AI workload extraction *(Day 2)*
3. Verified model pricing & baseline cost calculation
4. Optimization modeling (cheaper model alternatives, prompt caching, 24-hour batching, routing)
5. Interactive cost analytics & reporting (Recharts)
6. Report persistence and sharing (Supabase)

---

## 2. Technology Choices

- **Next.js App Router + TypeScript:** Enables unified frontend and server-side API route handlers (for upcoming LLM extraction and Supabase persistence) with end-to-end type safety.
- **Tailwind CSS + shadcn/ui + Lucide:** Provides a clean, accessible component system with predictable styling and zero external runtime bloat.
- **React Hook Form + Zod:** Decouples validation rules (`src/schemas/workload.ts`) from UI components so the exact same schemas can validate client forms, `localStorage` payloads, and upcoming API responses.
- **Vitest + Testing Library:** Fast TypeScript-native test runner for schema, persistence, and interactive form tests.
- **Recharts & Supabase (Installed for Upcoming Milestones):** Included in the project dependency baseline (`src/lib/supabase.ts` stubbed safely without active credentials) so analytics and persistence layers integrate cleanly without refactoring core tooling.

---

## 3. Current Project Structure (Day 1)

```text
src/
├── app/
│   ├── docs/page.tsx               # Technical documentation route
│   ├── globals.css                 # Design tokens & Tailwind base styles
│   ├── layout.tsx                  # Root layout, fonts, Header & Footer
│   └── page.tsx                    # Main Optimizer landing & workspace page
├── components/
│   ├── layout/                     # Header (with mobile menu) and Footer
│   ├── sections/                   # Hero, How It Works, Plain-English placeholder
│   ├── ui/                         # Reusable shadcn/ui-style primitives
│   └── workload/                   # WorkloadSummaryBar, WorkloadRowCard, WorkloadForm
├── config/
│   └── providers.ts                # Centralized provider/model catalog & example presets
├── hooks/
│   └── useWorkloadPersistence.ts   # Hydration-safe localStorage lifecycle hook
├── lib/
│   ├── storage.ts                  # Validated localStorage serialization & error recovery
│   ├── supabase.ts                 # Typed Supabase client placeholder for future milestones
│   └── utils.ts                    # Classname & formatting helpers
├── schemas/
│   └── workload.ts                 # Zod schemas for single and multi-row workloads
├── types/
│   └── workload.ts                 # Core domain TypeScript types
└── __tests__/                      # Vitest unit & component tests
```

---

## 4. Planned Backend, AI, and Database Structure

### AI Extraction Pipeline (Day 2)
- **Endpoint:** `POST /api/extract-workloads` (Next.js Route Handler)
- **Responsibility:** Accepts plain-English workload descriptions, invokes an LLM with structured output constraints, and validates returned entries against `workloadCollectionSchema` before hydrating them into the client form.
- **Security:** API keys remain strictly server-side via environment variables.

### Pricing & Optimization Engine (Upcoming)
- **Catalog Layer:** Expand `src/config/providers.ts` (or a database-backed pricing table) with verified official provider rates, context-window metadata, cache-read discounts, and batch pricing multipliers.
- **Calculation Layer:** Pure, deterministic TypeScript modules in `src/lib/calculator/` computing baseline spend and optimization deltas without mixing math into UI components.

### Database & Sharing Layer (Upcoming — Supabase)
- **`reports` table:** Stores saved optimization snapshots (`id`, `share_slug`, `title`, `created_at`, `summary_metrics`).
- **`report_workloads` table:** Normalized workload lines linked to each report.
- **Public Share Route:** `/reports/[slug]` rendering read-only Recharts breakdowns and exportable views.

---

## 5. Future Data Flow

```text
Plain-English Text ──▶ /api/extract-workloads (LLM + Zod)
                                │
                                ▼
Manual Form / Extracted Rows ──▶ Validated WorkloadInput[] ──▶ localStorage (Draft)
                                │
                                ▼
                    Pricing & Optimization Engine
                                │
                                ▼
             Cost Breakdown & Recharts Visualizations ──▶ Supabase Report Snapshot (/reports/[slug])
```
