# TokenWise Build Log

## Day 1 — 2026-12-12
**Hours worked:** 4
**Shipped today:** Set up Next.js App Router + TypeScript + Tailwind CSS + shadcn/ui foundation (`58f17d4`), responsive Header/Hero/Optimizer layout, multi-row `WorkloadForm` with React Hook Form + Zod validation, centralized `PROVIDERS_CATALOG`, hydration-safe `localStorage` persistence (`useWorkloadPersistence`), plain-English intake placeholder, `/docs` route, and initial Vitest setup.
**Learned:** Restoring `localStorage` state strictly inside `useEffect` behind a `hasHydrated` flag prevents SSR hydration mismatches in Next.js, and separating schemas/config early keeps form validation clean across remounts.
**Stuck on:** Browser extensions injecting `fdprocessedid` attributes triggered dev hydration warnings during manual testing, and corrupted `localStorage` payloads needed safe recovery without breaking initial render.
**Tomorrow:** AI-powered plain-English workload extraction and schema validation.

## Day 2 — 2026-12-13
**Hours worked:** 4
**Shipped today:** Built server-side `POST /api/extract-workloads` with `@google/genai` (`gemini-2.5-flash`) structured JSON decoding (`431518b`), prompt-injection boundaries (`PROMPTS.md`), Zod extraction validation, provenance-tagged `ExtractionReviewPanel` synced into `WorkloadForm`, per-IP rate limiting, and `$5/day` (`250 req/day`) `DailyBudgetGuard` + Vitest suites.
**Learned:** LLMs eagerly guess optional enum fields unless explicitly prohibited; separating `Provided by you`, `AI inferred`, and `Missing information` protects downstream pricing trust.
**Stuck on:** Live Gemini responses inferred `qualityRequirement` as `"good_enough"` / `"cheapest_that_works"` when omitted by the user, requiring a prompt + schema regression fix, plus clearing local Next.js dev asset/CSS caching hiccups.
**Tomorrow:** Implement verified model pricing data and deterministic cost engine.

## Day 3 — 2026-12-14
**Hours worked:** 4
**Shipped today:** Built versioned pricing catalog (`v2026-12-14.2` checked against official OpenAI, Anthropic, Gemini, Mistral, DeepSeek, Groq, and Together AI docs) (`bd6d403`), deterministic `BigInt` (`10^-12` scale) `cost-engine.ts` + `precision.ts`, prompt caching, 24h batching, ordered non-double-counted combined optimization, alternative model comparisons, pricing limitations panel, and comprehensive unit tests.
**Learned:** Auditing official vendor docs revealed deprecations (`gpt-4o`, `gpt-4o-mini`, `o3-mini`), Enterprise-only tiers (Groq Llama), and tier ambiguity (`gpt-4.1`); modeling explicit `unknown`/`unavailable` states and excluding deprecated models from recommendations is critical to avoid misleading `$0` totals.
**Stuck on:** Reconciling discrepancies across Groq tier ranges, DeepSeek peak vs. off-peak windows, Anthropic cache-write TTL fees, and Gemini hourly storage fees without inventing unverified assumptions.
**Tomorrow:** Interactive analytics dashboard, cost visualizations, and report export.

## Day 4 — 2026-12-15
**Hours worked:** 3.5
**Shipped today:** Built `ResultsDashboard` (`8939269`) with `OverviewKpiCards`, sortable responsive `WorkloadCostTable` (desktop table + mobile card list), Recharts `SpendingChartsGrid` (spending by workload, input/output split, provider/model comparison), Monthly/Annual view toggle, `OptimizationOpportunitiesPanel`, pure `transformers.ts`, partial-pricing labeling, and dashboard UI tests.
**Learned:** Driving every KPI, table row, and Recharts dataset strictly from pure `transformers.ts` functions over `PortfolioCostSummary` prevents any calculation drift across components.
**Stuck on:** Filtering unknown-price and self-hosted workloads out of chart dollar series cleanly while showing clear partial-estimate warnings and responsive mobile states.
**Tomorrow:** Supabase backend, authentication, cloud workspaces, shareable reports, and final Day 6 QA on `2026-12-16`.

## Day 5 — 2026-12-16
**Hours worked:** 3
**Shipped today:** Integrated `@supabase/ssr` (`d7a3b96`), initial SQL migration (`workspaces`, `workspace_workloads`, `shared_reports`, RLS policies, and `get_shared_report_by_hash` RPC), email/password auth routes + `/auth/callback`, protected `/workspaces` CRUD, duplicate-safe `localStorage` cloud import, cryptographic SHA-256 `/reports/[token]` read-only pages with expiry/revocation, and Day 5 test suites.
**Learned:** New Supabase projects with *"Grant API access to new tables automatically"* unchecked require explicit `GRANT USAGE` and `GRANT SELECT, INSERT, UPDATE, DELETE` statements on `public` tables for `authenticated` alongside RLS policies.
**Stuck on:** Hit local email redirect `ERR_CONNECTION_REFUSED`, Chrome autofill password mismatches, Supabase's 2 emails/hr built-in rate limit, and missing PostgreSQL table `GRANT`s blocking `/workspaces` until patched in the migration.
**Tomorrow:** Continuing same-day (`2026-12-16`) directly into Day 6: final QA, Routing + Meterline 20% levers, zero-login lead capture, OG images, CI, and Vercel deployment.

## Day 6(same day on 16/12/26) — 2026-12-16
**Hours worked:** 1
**Shipped today:** Completed final QA and submission deliverables later on `2026-12-16` (`93b570a` + final polish): added quality-aware Routing (`40/60` & `60/40`) and Meterline `-20%` capacity levers, `> $1,000/mo` and `< $50/mo` smart banners, zero-login `LeadCaptureCard` + `POST /api/leads/report` + Resend email helper + `202612160002_lead_reports.sql`, dynamic `next/og` Open Graph images on `/reports/[token]`, `.github/workflows/ci.yml`, serverless `/tmp` budget fallback, HTTP security headers, `89` passing tests, and all required engineering/GTM docs.
**Learned:** Next.js App Router route type-checking rejects helper exports (like `sanitizeRedirectPath`) inside `route.ts` files, and serverless production hosts require `os.tmpdir()` + memory fallback rather than writing under `process.cwd()`.
**Stuck on:** Cold outreach for user interviews had low same-day response velocity before evening IST; kept `CUSTOMER_CONVERSATIONS.md` strictly honest while wrapping up final Vercel deployment.
**Tomorrow:** Push final commit, finish Vercel production deployment + live smoke test, capture 3 screenshots/demo video, and submit.
