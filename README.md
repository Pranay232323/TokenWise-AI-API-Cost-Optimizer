# TokenWise — AI API Cost Optimizer

**Tagline:** *Understand your AI spending. Optimize every token.*

> **Recruiter Summary:** TokenWise is a production-minded full-stack B2B SaaS application built with Next.js App Router, TypeScript, Zod, Recharts, Google Gemini (`@google/genai`), and Supabase PostgreSQL + Auth + RLS. It turns plain-English or structured LLM workload specs into exact `BigInt` decimal monthly/annual USD cost forecasts, non-double-counted prompt caching & batching savings, quality-aware model alternatives, cloud-persisted workspaces, and cryptographically hashed read-only shareable reports.

---

## Key Features

- **Structured Workload Intake & Browser Persistence (Day 1):** Multi-row React Hook Form + Zod validated workload editor supporting OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq, Together AI, and Self-Hosted baselines with hydration-safe `localStorage` persistence.
- **Plain-English AI Workload Extraction (Day 2):** Server-side `POST /api/extract-workloads` powered by `@google/genai` (`^3.9.0`, `gemini-2.5-flash`) with prompt-injection boundaries (`PROMPTS.md`), strict Zod validation, provenance labels (`Provided by you` / `AI inferred` / `Missing information`), zero invented `qualityRequirement` defaults, 5,000-character max length, per-IP rate limiting, and a `$5/day` (`250 req/day`) budget guard.
- **Verified Pricing Catalog & Deterministic Cost Engine (Day 3):** Versioned catalog (`v2026-12-14.2`, verified `2026-12-14`) driven by exact `BigInt` scaled decimal arithmetic (`10^-12` internal scale) with rounding at display time only. Computes baseline spend, prompt caching, 24-hour batching, non-double-counted combined savings, and alternative model comparisons while excluding deprecated models (`gpt-4o`, `gpt-4o-mini`, `o3-mini`, `gemini-2.5-flash-lite`) from recommendations and never treating unknown pricing as `$0`.
- **Interactive Results Dashboard & Recharts Analytics (Day 4):** Overview KPI cards (with explicit **Partial Estimate** labeling), sortable breakdown table + mobile card layout, Monthly/Annual view switch, and Recharts Spending Distribution, Input/Output Split, and Provider/Model charts.
- **Supabase Auth, Cloud Workspaces & Read-Only Share Reports (Day 5):** Cookie-backed SSR authentication (`/auth/login`, `/auth/signup`, `/auth/reset-password`, `/auth/update-password`, `/auth/callback`), RLS-enforced PostgreSQL persistence (`/workspaces`), duplicate-safe browser-to-cloud import, cryptographic `256`-bit share tokens (`SHA-256` hashed at rest), expiration, instant owner revocation, and public read-only `/reports/[token]` views.
- **Production Hardening & Deployment Readiness (Day 6):** Serverless-safe `/tmp` + in-memory budget fallback (`FileBudgetStore`), defensive HTTP response headers in `next.config.ts`, `Cache-Control: no-store` API headers, open-redirect callback protection, updated `/docs`, and responsive header breakpoints across mobile (`375px`), tablet, and desktop.

---

## Technology Stack

- **Framework & Language:** Next.js 15 (App Router), React 19, TypeScript (strict mode)
- **Styling & UI:** Tailwind CSS, shadcn/ui primitives, Lucide icons, Recharts (`^2.15.3`)
- **Validation & Forms:** React Hook Form, `@hookform/resolvers`, Zod
- **AI Extraction:** Google Gen AI SDK (`@google/genai` `^3.9.0`), `gemini-2.5-flash` (never used for cost math)
- **Database & Auth:** Supabase (`@supabase/ssr`, `@supabase/supabase-js`) with PostgreSQL Row Level Security (RLS)
- **Testing:** Vitest, Testing Library, jsdom

---

## Architecture Overview

See [ARCHITECTURE.md](ARCHITECTURE.md) for the complete module map, database schema, RLS model, dashboard transformer pipeline, and serverless deployment notes.

---

## Local Setup & Environment Variables

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Create `.env.local` from `.env.example`:**
   ```env
   # Server-side Google Gemini API key (NEVER prefix with NEXT_PUBLIC_)
   GEMINI_API_KEY=

   # Supabase public project credentials (safe for browser/SSR use; RLS protects data)
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=

   # Optional server-only admin key (NEVER expose in client code)
   SUPABASE_SERVICE_ROLE_KEY=

   # Optional site URL fallback for non-browser callback origin resolution
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```
   > **Note:** Also supports `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` if copied directly from Supabase's Connect modal. Do not include `/rest/v1/` in `NEXT_PUBLIC_SUPABASE_URL`.
3. **Run local development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Supabase Configuration

1. Create a Supabase project in [Supabase Dashboard](https://supabase.com/dashboard).
2. Run **both** SQL migrations in [supabase/migrations/](supabase/migrations/) inside Supabase **SQL Editor**:
   - [supabase/migrations/202612160001_initial_schema.sql](supabase/migrations/202612160001_initial_schema.sql) (`workspaces`, `workspace_workloads`, `shared_reports`, RLS policies, and `GRANT`s)
   - [supabase/migrations/202612160002_lead_reports.sql](supabase/migrations/202612160002_lead_reports.sql) (zero-login `lead_reports`, `create_lead_shared_report` RPC, and updated `get_shared_report_by_hash` RPC)
3. Under **Authentication -> URL Configuration**, set **Site URL** and add `/auth/callback` (or `/**`) under **Redirect URLs**:
   - Local: `http://localhost:3000` and `http://localhost:3000/**`
   - Production: `https://<your-vercel-domain>` and `https://<your-vercel-domain>/auth/callback`
4. Optionally configure `RESEND_API_KEY` and `RESEND_FROM_EMAIL` for outbound lead report emails, and run [supabase/rls-verification.sql](supabase/rls-verification.sql) to verify cross-user isolation directly in PostgreSQL.

---

## Running Tests & Quality Checks

```bash
npm test          # Vitest unit & integration suites
npm run typecheck # TypeScript compiler check (tsc --noEmit)
npm run lint      # ESLint checks
npm run build     # Next.js production build
```

---

## Vercel Production Deployment Instructions

1. Ensure your latest commit is pushed to GitHub (`https://github.com/Pranay232323/TokenWise-AI-API-Cost-Optimizer.git`).
2. Import the GitHub repository into [Vercel](https://vercel.com/new) (Framework Preset: **Next.js**, Build Command: `npm run build`).
3. Add **Production Environment Variables** in Vercel **Project Settings -> Environment Variables**:
   - `GEMINI_API_KEY` *(Server-only secret)*
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_APP_URL` = `https://<your-production-domain>`
   - `RESEND_API_KEY` *(optional server-only secret for outbound report emails)*
   *(Never commit `.env.local` or add `NEXT_PUBLIC_` to `GEMINI_API_KEY`, `RESEND_API_KEY`, or `SUPABASE_SERVICE_ROLE_KEY`.)*
4. Deploy the project cleanly on Vercel.
5. Copy the resulting production URL (e.g., `https://tokenwise.vercel.app`) into Supabase **Authentication -> URL Configuration**:
   - Update **Site URL** to `https://<your-production-domain>`
   - Add `https://<your-production-domain>/auth/callback` (and `https://*.vercel.app/auth/callback` if preview deployments need Auth) to **Redirect URLs**.
6. Verify the live site end-to-end (homepage, AI extraction, calculations, login, cloud workspaces, and incognito `/reports/<token>` sharing).

---

## Decisions (5 Key Engineering & Product Trade-Offs)

1. **Deterministic `BigInt` Arithmetic Over Floating-Point or LLM Math (`cost-engine.ts`, `precision.ts`):**  
   LLMs hallucinate arithmetic, and IEEE-754 floats drift when multiplying millions of tokens by `$0.000000015/token` rates. We isolated Gemini strictly to plain-English extraction and built a pure `BigInt` (`10^-12` internal scale) pricing engine. *Trade-off:* Slightly more verbose helper code in `precision.ts`, in exchange for zero rounding drift and 100% reproducible unit tests.
2. **Explicit `Pricing unavailable` Statuses Over Estimated Defaults (`pricing-catalog.ts`):**  
   Several real models (`gpt-4o`, `gpt-4.1`, Groq tier-dependent endpoints, self-hosted clusters) have scheduled shutdowns, Enterprise-only agreements, or variable ranges. Instead of inventing average rates, TokenWise labels them `Pricing unavailable` / `API Pricing N/A`, excludes them from totals as **Partial Estimate**, and hides deprecated endpoints from active alternatives. *Trade-off:* Users with incomplete provider rows see fewer dollar badges, in exchange for trustworthy CFO-grade estimates.
3. **SHA-256 Token Hashes + `SECURITY DEFINER` RPC Over Direct Public `SELECT` Policies (`shared_reports`, `lead_reports`):**  
   Opening `SELECT` on report tables to `anon` risks leaking emails, company names, or listing active links. We store only 256-bit `SHA-256` token hashes in PostgreSQL with zero `anon` table privileges and serve public `/reports/<token>` lookups solely through `get_shared_report_by_hash(p_token_hash)`. *Trade-off:* Slightly higher SQL migration complexity, in exchange for zero PII exposure and instant revocation.
4. **Post-Results Zero-Login Lead Capture Alongside Optional Cloud Workspaces:**  
   Asking cold visitors from Hacker News or X to create a password upfront kills top-of-funnel conversion, yet returning engineers want multi-workspace editing. We paired instant zero-login email+report generation right under the results dashboard (`POST /api/leads/report`) with optional Supabase SSR workspaces (`/workspaces`). *Trade-off:* Two persistence entry paths (`shared_reports` and `lead_reports`), unified under one `get_shared_report_by_hash` public reader.
5. **Dual Non-Double-Counted Optimization Lanes Instead of Naive Addition:**  
   Adding caching savings + batching savings + model-downgrade savings + routing savings naively can claim `>100%` total savings. TokenWise evaluates caching -> remaining batching -> Meterline 20% in a strict sequence while presenting model downgrades and routing (`40/60` or `60/40`) as separate scenarios. *Trade-off:* Slightly denser comparison UI, in exchange for mathematically honest savings claims.

---

## Known Limitations

- **Serverless Per-Instance Limits:** In multi-instance serverless deployments (Vercel), `InMemoryIpRateLimiter` and `FileBudgetStore` (`/tmp/.tokenwise-state/daily-budget.json`) are scoped per warm runtime instance rather than globally shared. High-traffic multi-region production should back both with Redis or an atomic Supabase RPC.
- **Pricing Assumptions & Catalog Scope:** Static verified USD catalog (`v2026-12-14.2`, verified `2026-12-14`). Excludes Anthropic TTL cache-write premiums, Gemini hourly cache storage fees, DeepSeek off-peak UTC window discounts (uses conservative peak rates), and Mistral `+10%` regional US/EU surcharges. Unverified or tier-dependent models report `Pricing unavailable`.
- **Supabase Built-In Email Quota:** Default Supabase Auth emails are capped (~2/hr) until custom SMTP is configured under **Authentication -> SMTP Settings**.
- **Dependency Audit Notes:** `npm audit` flags `vitest` (`4.x` major) as dev-only and upstream major-version advisories for `postcss` (`next@16` major) and `zod` (`4.x` major); runtime API schemas enforce bounded string/array limits cleanly while preserving Next.js 15 + Zod 3 compatibility.

---

## Live Deployment, Screenshots & Demo

- **GitHub Repository:** `https://github.com/Pranay232323/TokenWise-AI-API-Cost-Optimizer`
- **Live Deployed URL:** `[Add your Vercel URL after deploying]`
- **Demo Video (60–90s):** `[Add Loom / YouTube unlisted link after recording]`
- **Screenshots (Add 3+ after deployment):**
  - `[Screenshot 1: Plain-English AI Extraction & Review]`
  - `[Screenshot 2: Cost Results Dashboard & Recharts Breakdown]`
  - `[Screenshot 3: Read-Only Public Report /reports/<token> & OG Card]`
- **Credentials & Config Status:** Supabase schema + RLS migrations (`202612160001` & `202612160002`) checked into repository; `.env.local` gitignored; Vercel production env vars, Resend key (optional), and production Supabase redirect URLs configured upon deploy.
