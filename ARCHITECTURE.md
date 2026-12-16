# TokenWise — System Architecture

## 1. Architectural Overview

TokenWise is built as a modular Next.js App Router application delivered across six milestones:

1. Structured workload intake and local persistence *(Day 1)*
2. Plain-English AI workload extraction & review *(Day 2)*
3. Verified model pricing catalog & deterministic cost/optimization engine *(Day 3)*
4. Results dashboard, spending breakdown & Recharts visualizations *(Day 4)*
5. Supabase PostgreSQL backend, authentication, cloud workspaces & shareable read-only reports *(Day 5)*
6. Production hardening, serverless adaptation, security headers & deployment readiness *(Day 6)*

---

## 2. Technology Choices

- **Next.js 15 App Router + TypeScript:** Unified frontend UI, Server Components, Middleware session refresh, and Node.js API routes (`/api/extract-workloads`, `/api/workspaces/*`, `/api/reports/[token]`) with defensive security headers in `next.config.ts`.
- **Supabase SSR (`@supabase/ssr`, `@supabase/supabase-js`):** PostgreSQL database, Row Level Security (RLS), PKCE email/password Auth, cookie-backed server/middleware sessions, and scoped public report RPC.
- **Google Gen AI SDK (`@google/genai` `^3.9.0`) + `gemini-2.5-flash`:** Used strictly for natural-language workload extraction; never used for cost calculation or model ranking.
- **Deterministic TypeScript Cost Engine (`src/lib/calculator/`):** Single source of truth backed by `BigInt` scaled decimal math (`10^-12` internal scale). Used uniformly across live optimizer edits, saved cloud workspaces, and public read-only shared reports.
- **Recharts (`^2.15.3`):** Responsive client-side charts driven strictly by `src/lib/dashboard/transformers.ts`.
- **Tailwind CSS + shadcn/ui + Lucide:** Responsive B2B SaaS UI primitives (`375px` mobile drawer, tablet drawer below `1024px`, full desktop header at `lg:`+).
- **React Hook Form + Zod:** Shared validation contracts across forms, `localStorage`, API routes, and database mapping.
- **Vitest + Testing Library:** Automated unit and integration tests using fixed deterministic pricing fixtures and mocked Supabase clients.

---

## 3. Current Project Structure (Day 6)

```text
supabase/
├── migrations/202612160001_initial_schema.sql  # Tables, triggers, RLS policies, grants, get_shared_report_by_hash RPC
└── rls-verification.sql                        # Manual PostgreSQL/RLS verification script
src/
├── middleware.ts                               # Refreshes Supabase Auth session & protects /workspaces
├── app/
│   ├── api/
│   │   ├── extract-workloads/route.ts          # Server-side Gemini extraction endpoint (Cache-Control: no-store)
│   │   ├── reports/[token]/route.ts            # Rate-limited public shared report lookup (Cache-Control: no-store)
│   │   └── workspaces/                         # Authenticated workspace CRUD, local import, share & revoke routes
│   ├── auth/                                   # Login, signup, reset-password, update-password & open-redirect-safe /auth/callback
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
│   ├── layout/                                 # Header (lg breakpoint + mobile drawer) and Footer
│   ├── reports/                                # PublicSharedReportView
│   ├── sections/                       # Hero, How It Works, PlainEnglishIntakeSection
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
│   │   ├── budget-guard.ts                     # Serverless-safe (/tmp + memory fallback) $5/day Gemini spend guard
│   │   ├── rate-limiter.ts                     # In-memory per-IP rate limiter (extraction & public reports)
│   │   └── share-tokens.ts                     # crypto.randomBytes(32) generator & SHA-256 hash helpers
│   ├── supabase/
│   │   ├── config.ts                           # Graceful config detection & origin helper
│   │   ├── client.ts                           # Browser SSR client
│   │   ├── middleware.ts                       # Cookie-sync session & route guard helper
│   │   └── server.ts                           # Server Component & API route client + getAuthenticatedUser()
│   ├── workspaces/
│   │   ├── api-helpers.ts                      # Shared route handlers, auth guards & Cache-Control: no-store headers
│   │   └── service.ts                          # Workspace CRUD, duplicate-safe import & share-token operations
│   └── storage.ts                              # Validated localStorage serialization & error recovery
├── schemas/                                    # Zod schemas for workloads, AI extraction, workspaces & share tokens
└── types/                                      # Domain, extraction, pricing & workspace TypeScript contracts
```

---

## 4. Supabase Backend, RLS & Share-Token Architecture

### Schema, Grants & Row Level Security
- **`workspaces`:** `id (uuid)`, `user_id (uuid -> auth.users)`, `name`, `catalog_version`, `last_verified_date`, `created_at`, `updated_at`.
- **`workspace_workloads`:** Stores all Day 1–3 workload attributes with non-negative/range `CHECK` constraints and parent workspace ownership checks.
- **`shared_reports`:** Stores `workspace_id`, `user_id`, `report_title`, unique SHA-256 `token_hash`, `token_prefix`, `workloads_snapshot (jsonb)`, `catalog_version`, `catalog_verified_date`, `expires_at`, `revoked_at`.
- **Grants & Policies:** Explicit table `GRANT`s give `authenticated` CRUD gated by `auth.uid() = user_id` RLS policies. `anon` has no direct table privileges and queries solely through `SECURITY DEFINER` RPC `public.get_shared_report_by_hash(p_token_hash)`, which strips all private IDs and emails.

---

## 5. System Diagram & End-to-End Data Flow

```mermaid
flowchart LR
  User["Visitor Browser (React + RHF + localStorage)"]
  IntakeApi["POST /api/extract-workloads\n(Rate Limiter + $5/day Guard)"]
  Gemini["Google Gemini 2.5 Flash\n(Structured JSON Extraction Only)"]
  Engine["Deterministic BigInt Cost Engine\n(src/lib/calculator/cost-engine.ts)"]
  Dashboard["Results Dashboard & Recharts\n(Savings Levers + Smart CTAs)"]
  LeadApi["POST /api/leads/report\n(Zero-Login Capture + Resend)"]
  Workspaces["Supabase Auth + /workspaces\n(Cloud Sync & Share Mgmt)"]
  DB["Supabase PostgreSQL + RLS\n(workspaces, shared_reports, lead_reports)"]
  PublicReport["Public /reports/[token]\n+ Dynamic OG Image (next/og)"]

  User -->|"Plain English <= 5k chars"| IntakeApi
  IntakeApi --> Gemini
  Gemini -->|"Zod Validated + Provenance"| User
  User -->|"Manual / Edited Workloads"| Engine
  Engine --> Dashboard
  Dashboard -->|"Save Report + Email"| LeadApi
  Dashboard <-->|"Optional Sign-In"| Workspaces
  LeadApi -->|"create_lead_shared_report RPC"| DB
  Workspaces -->|"RLS Owner Scoped"| DB
  DB -->|"get_shared_report_by_hash RPC"| PublicReport
```

### Data Flow: Plain-English Input to Final Public Report
1. **Intake (`POST /api/extract-workloads`):** Untrusted text (`<= 5,000` chars) passes IP rate limiting (`10/min`, `30/hr`) and `$5/day` budget reservation, calls Gemini 2.5 Flash wrapped in `<untrusted_workload_description>` boundaries, validates structured JSON with Zod, rejects fabricated `qualityRequirement` defaults, and returns `Provided by you` / `AI inferred` / `Missing information` fields for user review.
2. **Deterministic Calculation (`calculatePortfolioCost`):** Reviewed workloads sync into the React Hook Form state (`localStorage` persisted) and run through pure `BigInt` math (`10^-12` scale) against versioned catalog `v2026-12-14.2` — computing baseline spend, standalone caching, batching, combined caching+batching, smart routing (`40/60` or `60/40`), Meterline `-20%` committed capacity, and top 3 compatible alternatives.
3. **Persistence & Public Sharing (`POST /api/leads/report` or `/api/workspaces/[id]/shares`):** Generates a 256-bit `crypto.randomBytes(32)` token, persists only `SHA-256(token)` + `workloads_snapshot` in PostgreSQL, optionally sends transactional email via Resend, and renders `/reports/[token]` + dynamic Open Graph image (`opengraph-image.tsx`) without exposing PII.

---

## 6. Bounding LLM Cost & Latency
- **Model Selection:** Uses `gemini-2.5-flash` with deterministic `responseSchema` decoding (`maxOutputTokens` capped, single transient retry on 429/5xx, `<= 15s` request budget) rather than heavyweight reasoning models.
- **Abuse Controls:** Hard `5,000`-character input cap, per-IP sliding window rate limiter (`10/min`, `30/hr`), and `DailyBudgetGuard` (`250 requests/day` and conservative `$5.00/day` worst-case cost reservation reconciled against actual token usage).
- **Zero-LLM Math:** All cost/optimization updates occur in synchronous TypeScript (`< 2ms` client compute), avoiding extra LLM latency or cost on edits.

---

## 7. Production Security, Serverless Caveats & Scaling to 10,000 Reports/Day

- **Current Security Baseline:** HTTP security headers (`next.config.ts`), `Cache-Control: no-store` on API routes, open-redirect-guarded `/auth/callback`, strict Postgres RLS policies + explicit role `GRANT`s, and `FileBudgetStore` (`os.tmpdir()` + in-memory fallback on Vercel).
- **What We Would Change to Handle 10,000 Reports/Day:**
  1. **Distributed Rate Limiting & Budget Guard:** Swap `InMemoryIpRateLimiter` and `FileBudgetStore` for **Upstash Redis** (sliding-window Lua script) or a **Supabase atomic counter RPC** so all Vercel Edge/Serverless containers share one `$5/day` ceiling and IP quota globally.
  2. **Async Email & OG Image Caching:** Push outbound Resend email dispatches into a background queue (e.g., **Inngest / Upstash QStash**) so `POST /api/leads/report` returns in `< 150ms`, and cache immutable `valid` `/reports/[token]/opengraph-image` PNG responses at Vercel CDN (`Cache-Control: public, s-maxage=3600`, invalidated on owner revocation via short TTL or versioned query key).
  3. **Read Replicas & Indexed Archival:** Partition/archive expired rows in `shared_reports` and `lead_reports`, and move `get_shared_report_by_hash` reads onto a Supabase read replica if public share traffic spikes from viral HN/X posts.
  4. **Pricing Catalog Automation:** Move `PRICING_CATALOG` into a versioned DB/Edge Config table updated via scheduled verification CI checks rather than code deploys.
