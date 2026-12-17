# TokenWise — Engineering DevLog (`DEVLOG.md`)

A chronological engineering log alongside [BUILD_LOG.md](BUILD_LOG.md), documenting technical decisions, bugs resolved, and commits shipped during the build.

---

## 2026-12-12 — Foundation & Workload Intake (`58f17d4`)
- Initialized Next.js 15 App Router, TypeScript strict mode, Tailwind CSS, shadcn/ui primitives, React Hook Form, Zod, and Vitest.
- Designed centralized provider/model configuration (`src/config/providers.ts`) covering OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq, and Together AI.
- Solved SSR hydration safety for browser drafts by loading `localStorage` (`tokenwise.workloads.v1`) inside a mounted `useEffect` (`hasHydrated`) and validating stored JSON before restoring state.

## 2026-12-13 — Plain-English AI Extraction (`431518b`)
- Added `POST /api/extract-workloads` powered by `@google/genai` (`gemini-2.5-flash`) with structured `responseSchema` JSON decoding and prompt-injection isolation (`<UNTRUSTED_USER_WORKLOAD_DESCRIPTION>`).
- Caught and fixed a live regression where Gemini silently invented `qualityRequirement` defaults (`"good_enough"` / `"cheapest_that_works"`) when none were stated; updated `PROMPTS.md`, Zod schema, and unit tests to require explicit user confirmation.
- Implemented IP rate limiting (`10/min`, `30/hr`) and a `$5/day` (`250 req/day`) budget guard (`DailyBudgetGuard`).

## 2026-12-14 — Verified Pricing Catalog & Deterministic Cost Engine (`bd6d403`)
- Built `BigInt` scaled decimal arithmetic (`10^-12` internal scale in `precision.ts`) and pure calculation functions (`cost-engine.ts`) with rounding only at display time.
- Audited every model record (`v2026-12-14.2`) against official vendor pricing docs; added `unknown`, `unavailable`, and `not_applicable` states so unverified models never display `$0` and deprecated models (`gpt-4o`, `gpt-4o-mini`, `o3-mini`, `gemini-2.5-flash-lite`) are excluded from active recommendations.

## 2026-12-15 — Results Dashboard & Recharts Analytics (`8939269`)
- Built `ResultsDashboard`, KPI overview cards (with **Partial Estimate** labeling), sortable breakdown table + mobile card layout, Monthly/Annual view switch, and Recharts charts (`Monthly Spend by Workload`, `Input vs. Output Cost Breakdown`, `Provider & Model Comparison`) backed strictly by pure transformer functions in `src/lib/dashboard/transformers.ts`.

## 2026-12-16 — Supabase Auth, Workspaces, Share Links & Day 6 Production Polish (`d7a3b96`, `93b570a`)
- Integrated `@supabase/ssr` email/password auth, PKCE `/auth/callback`, PostgreSQL schema (`workspaces`, `workspace_workloads`, `shared_reports`), RLS policies, and SHA-256 read-only `/reports/[token]` lookups (`get_shared_report_by_hash`).
- Resolved three live issues against Supabase: email callback redirect matching, built-in 2 emails/hour rate limiting, and explicit `GRANT SELECT, INSERT, UPDATE, DELETE` permissions for `authenticated` when auto-grants are disabled.
- Added deterministic Smart Routing (`40/60` and `60/40`), Meterline `-20%` committed capacity, `> $1,000/mo` and `< $50/mo` dashboard CTAs, zero-login post-results `LeadCaptureCard` (`POST /api/leads/report` + `202612160002_lead_reports.sql` + Resend support), dynamic `next/og` Open Graph images, `.github/workflows/ci.yml`, `os.tmpdir()` serverless budget fallback, HTTP security headers, and `89` passing Vitest tests.

## 2026-12-17 — Live Deployment, Auth Redirect Fix & Final Verification
- Deployed to Vercel (`https://tokenwise-optimizer.vercel.app/`), connected Supabase production redirects, and verified live Gemini extraction, Recharts analytics, zero-login report generation, and PII-stripped `/reports/<token>` rendering.
- Fixed a post-login client router cache bounce (`LoginForm.tsx`, `/auth/login`, and `prefetch={false}` on `/workspaces` links) so sign-in, sign-up, and password reset navigate cleanly to `/`.
- Verified Lighthouse Mobile scores in Incognito (`Performance: 99`, `Accessibility: 96`, `Best Practices: 96`, `SEO: 100`) and finalized screenshots + walkthrough demo video in `README.md`.
