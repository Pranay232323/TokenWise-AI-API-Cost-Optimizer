# TokenWise — Automated Tests (`TESTS.md`)

All tests use **Vitest** (`vitest run`), **Testing Library**, and **jsdom** with fixed deterministic pricing fixtures and mocked Gemini/Supabase clients so CI never spends money or touches live production databases.

## Running the Suite

```bash
npm test            # Run all 16 test files (89 tests)
npm run typecheck   # TypeScript strict check
npm run lint        # ESLint
npm run build       # Production Next.js build
```

---

## Test Inventory

| File | Count | What It Verifies |
| :--- | :---: | :--- |
| [cost-engine.test.ts](src/__tests__/cost-engine.test.ts) | 14 | Baseline monthly/annual `BigInt` math, multi-workload totals, zero requests/tokens, invalid/negative rejection, unknown pricing (`Pricing unavailable`, never `$0`), prompt caching, 24h batching, **no double-counting** in combined caching+batching, and deprecated model filtering. |
| [day6-production-hardening.test.ts](src/__tests__/day6-production-hardening.test.ts) | 6 | Quality-aware **Routing** splits (`40/60`, disabled on frontier) and **Meterline `-20%`** committed capacity without double-counting, zero-login lead capture validation/rate-limiting/RPC calls, open-redirect callback sanitization, `FileBudgetStore` read-only fallback, and `Cache-Control: no-store` headers. |
| [extraction-validator.test.ts](src/__tests__/extraction-validator.test.ts) | 11 | Strict Zod validation of Gemini JSON output, malformed JSON handling, regression check ensuring missing `qualityRequirement` is never silently defaulted, invalid provider/model rejection, negative numbers, and multi-workload extraction. |
| [extraction-service.test.ts](src/__tests__/extraction-service.test.ts) | 7 | `POST /api/extract-workloads` service handler: empty/`>5,000`-char rejection, Gemini API failure fallback, per-IP rate limiting (`10/min`), `$5/day` spend cap enforcement, and mocked Gemini responses. |
| [day5-auth-workspaces.test.ts](src/__tests__/day5-auth-workspaces.test.ts) | 5 | `401` unauthenticated blocks on `/api/workspaces*`, `503` unconfigured Supabase fallback, workspace save/list/get/update/delete CRUD, User A vs. User B isolation checks, and duplicate-safe local workload import. |
| [day5-share-reports.test.ts](src/__tests__/day5-share-reports.test.ts) | 3 | `crypto.randomBytes(32)` token generation, SHA-256 `token_hash` verification (raw token never stored), public read-only lookup stripping private fields, invalid/expired/revoked responses (`404`/`410`), cross-user revoke rejection, and IP rate limiting. |
| [dashboard-transformers.test.ts](src/__tests__/dashboard-transformers.test.ts) | 6 | Overview KPI math, partial-pricing flags, chart filtering (no `$0` plots for unknown pricing), sorting, period scaling, and optimization summaries. |
| [pricing-catalog.test.ts](src/__tests__/pricing-catalog.test.ts) | 6 | Pricing catalog integrity, source URLs, active vs. deprecated flags, self-hosted `not_applicable` records, and unknown Groq/Together entries. |
| [workload-schema.test.ts](src/__tests__/workload-schema.test.ts) | 8 | Zod form schema checks for valid workloads, missing fields, negative requests, and 0–100 percentages. |
| [workload-storage.test.ts](src/__tests__/workload-storage.test.ts) | 5 | `localStorage` save/restore/clear and recovery from corrupted stored JSON. |
| [workload-form.test.tsx](src/__tests__/workload-form.test.tsx) | 5 | Adding/removing rows, validation error display, `localStorage` persistence across remounts, and clearing saved drafts. |
| [extraction-ui.test.tsx](src/__tests__/extraction-ui.test.tsx) | 3 | Plain-English intake UI: mocked `/api/extract-workloads`, provenance labels, editing extracted rows, preserving manual entries, and error fallback. |
| [results-dashboard-ui.test.tsx](src/__tests__/results-dashboard-ui.test.tsx) | 3 | KPI cards, Recharts charts, sortable table, monthly/annual toggle, optimization cards, and zero-login lead capture card. |
| [cost-analysis-ui.test.tsx](src/__tests__/cost-analysis-ui.test.tsx) | 1 | USD baseline display, caching savings, alternatives, pricing limitations, and unknown/self-hosted warnings. |
| [day5-ui.test.tsx](src/__tests__/day5-ui.test.tsx) | 4 | Read-only `/reports/[token]` view, revoked/expired views, catalog mismatch warning, `localStorage` retention on failed import, and delete confirmation. |
| [page-sections.test.tsx](src/__tests__/page-sections.test.tsx) | 2 | Mobile header navigation toggle and example prompt insertion + empty validation. |
