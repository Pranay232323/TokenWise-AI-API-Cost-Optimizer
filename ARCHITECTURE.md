# TokenWise — System Architecture

## 1. Architectural Overview

TokenWise is built as a modular Next.js App Router application designed across five milestones:

1. Structured workload intake and local persistence *(Day 1)*
2. Plain-English AI workload extraction & review *(Day 2)*
3. Verified model pricing catalog & deterministic cost/optimization engine *(Day 3)*
4. Results dashboard, spending breakdown & Recharts visualizations *(Day 4)*
5. Supabase PostgreSQL backend, authentication, cloud workspaces & shareable read-only reports *(Day 5)*

---

## 2. Technology Choices

- **Next.js App Router + TypeScript:** Unified frontend UI, Server Components, Middleware session refresh, and Node.js API routes (`/api/extract-workloads`, `/api/workspaces/*`, `/api/reports/[token]`).
- **Supabase SSR (`@supabase/ssr`, `@supabase/supabase-js`):** PostgreSQL database, Row Level Security (RLS), PKCE email/password Auth, cookie-backed server/middleware sessions, and scoped public report RPC.
- **Google Gen AI SDK (`@google/genai` `^3.9.0`) + `gemini-2.5-flash`:** Used strictly for natural-language workload extraction; never used for cost calculation or model ranking.
- **Deterministic TypeScript Cost Engine (`src/lib/calculator/`):** Single source of truth backed by `BigInt` scaled decimal math (`10^-12` internal scale). Used uniformly across live optimizer edits, saved cloud workspaces, and public read-only shared reports.
- **Recharts (`^2.15.3`):** Responsive client-side charts driven strictly by `src/lib/dashboard/transformers.ts`.
- **Tailwind CSS + shadcn/ui + Lucide:** Consistent SaaS UI primitives.
- **React Hook Form + Zod:** Shared validation contracts across forms, `localStorage`, API routes, and database mapping.
- **Vitest + Testing Library:** Automated unit and integration tests using fixed deterministic pricing fixtures and mocked Supabase clients.

---

## 3. Current Project Structure (Day 5)

```text
supabase/
├── migrations/202612160001_initial_schema.sql  # Tables, triggers, RLS policies, get_shared_report_by_hash RPC
└── rls-verification.sql                        # Manual PostgreSQL/RLS verification script
src/
├── middleware.ts                               # Refreshes Supabase Auth session & protects /workspaces
├── app/
│   ├── api/
│   │   ├── extract-workloads/route.ts          # Server-side Gemini extraction endpoint
│   │   ├── reports/[token]/route.ts            # Rate-limited public shared report lookup
│   │   └── workspaces/                         # Authenticated workspace CRUD, local import, share & revoke routes
│   ├── auth/                                   # Login, signup, reset-password, update-password & /auth/callback
│   ├── docs/page.tsx                           # Technical documentation route
│   ├── reports/[token]/page.tsx                # Public read-only shared report SSR page
│   ├── workspaces/page.tsx                     # Protected saved workspaces list page
│   ├── layout.tsx                              # Root layout, Header (with AuthAccountMenu) & Footer
│   └── page.tsx                                # Main Optimizer workspace (supports ?workspace=<id>)
├── components/
│   ├── auth/                                   # AuthAccountMenu, AuthFormCard, Login/Signup/Reset/Update forms
│   ├── cost/CostAnalysisSection.tsx            # Delegates to ResultsDashboard
│   ├── dashboard/                              # ResultsDashboard (supports readOnly + catalog notice), KPIs, charts, table
│   ├── extraction/                             # ExtractionReviewPanel & ExtractionReviewCard
│   ├── layout/                                 # Header (with Workspaces link & mobile menu) and Footer
│   ├── reports/                                # PublicSharedReportView
│   ├── sections/                               # Hero, How It Works, PlainEnglishIntakeSection
│   ├── ui/                                     # Reusable shadcn/ui-style primitives
│   ├── workload/                               # OptimizerWorkspace, WorkloadForm, WorkloadRowCard, WorkloadSummaryBar
│   └── workspaces/                             # CloudWorkspaceBar (Save/Update/Import/Share) & WorkspacesListClient
├── config/
│   ├── pricing-catalog.ts                      # Versioned verified pricing records & official source metadata
│   └── providers.ts                            # Centralized provider/model catalog & example presets
├── hooks/
│   └── useWorkloadPersistence.ts               # Hydration-safe localStorage lifecycle hook
├── lib/
│   ├── calculator/                             # Deterministic BigInt cost engine & precision helpers
│   ├── dashboard/transformers.ts               # Pure chart, table, KPI & optimization view-model transformers
│   ├── extraction/                             # Gemini client, prompts, service, validator
│   ├── security/
│   │   ├── daily-budget.ts                     # File-backed $5/day Gemini spend guard
│   │   ├── rate-limiter.ts                     # In-memory per-IP rate limiter (used for extraction & public reports)
│   │   └── share-tokens.ts                     # crypto.randomBytes(32) generator & SHA-256 hash helpers
│   ├── supabase/
│   │   ├── config.ts                           # Graceful config detection & origin helper
│   │   ├── client.ts                           # Browser SSR client
│   │   ├── middleware.ts                       # Cookie-sync session & route guard helper
│   │   └── server.ts                           # Server Component & API route client + getAuthenticatedUser()
│   ├── workspaces/
│   │   ├── api-helpers.ts                      # Shared testable route handlers & authorization guards
│   │   └── service.ts                          # Workspace CRUD, duplicate-safe import & share-token operations
│   └── storage.ts                              # Validated localStorage serialization & error recovery
├── schemas/                                    # Zod schemas for workloads, AI extraction, workspaces & share tokens
└── types/                                      # Domain, extraction, pricing & workspace TypeScript contracts
```

---

## 4. Supabase Backend, RLS & Share-Token Architecture (Day 5)

### Schema & Row Level Security
- **`workspaces`:** `id (uuid)`, `user_id (uuid -> auth.users)`, `name`, `catalog_version`, `last_verified_date`, `created_at`, `updated_at`.
  - RLS policies restrict `SELECT`, `INSERT`, `UPDATE`, `DELETE` strictly to `auth.uid() = user_id`.
- **`workspace_workloads`:** Stores all Day 1–3 workload attributes (`client_workload_id`, `position`, `name`, `provider`, `model`, `monthly_requests`, `avg_input_tokens`, `avg_output_tokens`, `task_type`, `quality_requirement`, `repeated_input_prefix_pct`, `batchable_requests_pct`) with positive/range CHECK constraints and owner-scoped RLS.
- **`shared_reports`:** Stores `workspace_id`, `user_id`, `report_title`, `token_hash` (unique), `token_prefix`, `workloads_snapshot (jsonb)`, `catalog_version`, `catalog_verified_date`, `expires_at`, `revoked_at`.
  - Direct table access is restricted to the owning user (`auth.uid() = user_id`). Anonymous/public callers never query `shared_reports` directly.
- **Public Lookup RPC (`public.get_shared_report_by_hash(p_token_hash)`):**
  - `SECURITY DEFINER` function with `search_path = public` granted to `anon` and `authenticated`.
  - Accepts only the SHA-256 hash of a raw token and returns `{ status, report_title, workloads_snapshot, catalog_version, catalog_verified_date, created_at, expires_at }` (`valid | not_found | revoked | expired`)—never exposing `user_id`, `workspace_id`, `token_hash`, or owner email.

### Cryptographic Share Tokens
- Tokens are generated server-side via `crypto.randomBytes(32).toString("base64url")`.
- Only `SHA-256(rawToken)` is stored in `shared_reports.token_hash`; raw tokens are returned once at creation time in the response path `/reports/<rawToken>` and cannot be recovered later.
- Public lookups (`/api/reports/[token]`) enforce per-IP rate limiting (`30 req/min`, `200 req/hr`) via `publicReportRateLimiter`.

### Local-to-Cloud Import & Hybrid Persistence
- Unauthenticated visitors use validated `localStorage` (`tokenwise.workloads.v1`) without interruption.
- Authenticated users opening `/?workspace=<id>` load their cloud workspace directly without overwriting local browser drafts.
- When signed in on an unsaved draft with non-blank local workloads, `CloudWorkspaceBar` offers an explicit **Import Local Workloads** action (`POST /api/workspaces/import`) that checks workload signatures to prevent duplicate cloud workspaces and preserves `localStorage` if the API call fails.

---

## 5. Dashboard Data Flow & Pricing Integrity (Days 3–4)

- All metrics (live optimizer, saved workspaces, and read-only shared reports) flow through `calculatePortfolioCost` -> `src/lib/dashboard/transformers.ts`.
- Shared reports record the `catalogVersion` and `catalogVerifiedDate` used at share creation; if a later catalog version is deployed, `ResultsDashboard` surfaces an explicit mismatch notice instead of silently claiming historical snapshot parity.
- All Day 3 safeguards remain preserved: unknown/unavailable pricing never becomes `$0`, partial totals carry warnings, deprecated models are excluded from active recommendations, and variable fee exclusions remain disclosed.

---

## 6. AI Extraction & Security Architecture (Day 2)

- `POST /api/extract-workloads` uses `gemini-2.5-flash` (`@google/genai`) with untrusted data delimiters, strict Zod validation, anti-default `qualityRequirement` guarding, per-IP rate limiting (`10/min`, `30/hr`), `5,000`-char max input, and a disk-backed `$5/day` (`250 req/day`) spend guard.
