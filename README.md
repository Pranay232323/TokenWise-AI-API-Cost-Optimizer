# TokenWise — AI API Cost Optimizer

**Tagline:** *Understand your AI spending. Optimize every token.*

TokenWise is a SaaS web application that helps developers, startups, and engineering teams analyze their LLM API usage, understand workload economics, save cloud workspaces, share read-only reports, and discover cost optimization opportunities across providers, caching, batching, and model routing.

---

## Current Implementation Status

**Current Milestone:** Day 5 — Supabase Backend, Authentication, Cloud Workspaces & Shareable Reports

### Completed (Days 1–5)
- **Day 1 — Foundation & Workload Input:**
  - Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui foundation
  - Responsive SaaS layout (Header with mobile drawer, Hero, Workload Optimizer, How It Works, and `/docs` Documentation page)
  - Centralized provider/model catalog supporting OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq, Together AI, Self-Hosted (infra excluded), and legacy open-weight entries
  - Multi-row interactive workload input form with React Hook Form + Zod validation + hydration-safe `localStorage` persistence
- **Day 2 — Plain-English AI Extraction (`POST /api/extract-workloads`):**
  - Powered by `@google/genai` (`^3.9.0`) using `gemini-2.5-flash` with structured JSON schema decoding and transient retry handling
  - Prompt-injection-resistant prompts (`PROMPTS.md`), strict Zod validation, provenance tracking, and no invented `qualityRequirement` defaults
  - Server-side security & cost controls: 5,000-character max input, per-IP rate limiting, 250 requests/day cap, and a conservative `$5/day` LLM spend guard
- **Day 3 — Verified Pricing Catalog & Deterministic Cost Engine (`src/config/pricing-catalog.ts`, `src/lib/calculator/`):**
  - Catalog version `2026-12-14.2` (last verified `2026-12-14`), USD per 1M tokens
  - Exact `BigInt` scaled decimal arithmetic (`precision.ts`) with rounding only at display time
  - Per-workload and portfolio monthly/annual USD baseline calculations, prompt caching, batch processing, ordered non-double-counting combined optimization pipeline, and alternative model comparison
- **Day 4 — Results Dashboard & Visualizations (`src/components/dashboard/`, `src/lib/dashboard/transformers.ts`):**
  - Overview KPI cards with explicit **Partial Estimate** labeling when unpriced workloads exist
  - Sortable responsive workload breakdown table (desktop table + mobile card list)
  - Recharts visualizations (Spending Distribution, Input vs. Output Split, Provider & Model Comparison) and Monthly / Annual view toggle
- **Day 5 — Supabase Backend, Authentication & Shareable Reports:**
  - **PostgreSQL Schema & RLS Migration (`supabase/migrations/202612160001_initial_schema.sql`):** Checked-in migration defining `workspaces`, `workspace_workloads`, `shared_reports`, triggers, indexes, strict owner-scoped RLS policies on every table, and a scoped `SECURITY DEFINER` RPC `get_shared_report_by_hash(p_token_hash)` for public report reads
  - **Authentication (`src/app/auth/*`, `src/middleware.ts`):** Email/password Sign Up, Sign In, Sign Out, email confirmation callback (`/auth/callback`), password reset request & update-password flows, middleware route protection on `/workspaces`, and Header account menu
  - **Cloud Workspaces (`/workspaces`, `/api/workspaces/*`):** Save named workspaces, list/open/update/delete with confirmation, explicit user-confirmed local-to-cloud `localStorage` import with duplicate prevention, and failure retention of local drafts
  - **Read-Only Shareable Reports (`/reports/[token]`, `/api/reports/[token]`):** Server-side cryptographically random tokens (`crypto.randomBytes(32)`), SHA-256 `token_hash` storage (raw token never persisted), optional expiration, owner revocation, per-IP lookup rate limiting, recorded pricing catalog version check, and read-only `ResultsDashboard` rendering

### External Configuration Required to Activate Cloud Features
> **Honest Status Note:** All Supabase backend, Auth, RLS migration, cloud workspace, and share-report code is implemented and unit-tested against mocks. No external Supabase credentials have been connected yet in `.env.local` in this workspace, so the app runs cleanly in **local browser mode** until you add your Supabase project URL and anon key and run the migration.

---

## Supabase Setup Instructions

1. **Create a Supabase Project:**
   - Create a project in [Supabase Dashboard](https://supabase.com/dashboard).
2. **Apply Database Schema & RLS Migration:**
   - Open **SQL Editor** in your Supabase project (or use `supabase db push` with the Supabase CLI) and execute [`supabase/migrations/202612160001_initial_schema.sql`](supabase/migrations/202612160001_initial_schema.sql).
   - Optionally run [`supabase/rls-verification.sql`](supabase/rls-verification.sql) to manually verify cross-user RLS isolation and public RPC behavior against live PostgreSQL.
3. **Configure Authentication Redirects & Email:**
   - In **Authentication -> URL Configuration**, set Site URL (e.g. `http://localhost:3000`) and add `http://localhost:3000/auth/callback` (and production domain `/auth/callback`) to **Redirect URLs**.
   - Supabase Auth's built-in email service handles signup confirmations and password recovery emails out of the box (subject to Supabase's built-in rate limits). For production volume/custom branding, configure custom SMTP in **Authentication -> Email Templates / SMTP Settings**.
4. **Set Environment Variables in `.env.local`:**
   ```env
   GEMINI_API_KEY=your_google_gemini_api_key_here
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   # Optional server-only key (never expose with NEXT_PUBLIC_)
   SUPABASE_SERVICE_ROLE_KEY=
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```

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

## Installation and Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and configure `GEMINI_API_KEY` and Supabase credentials (the optimizer and cost dashboard also remain usable locally without Supabase or Gemini configured).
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
