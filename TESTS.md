# TokenWise — Automated Test Suite (`TESTS.md`)

All automated tests run via **Vitest** (`vitest run`) + **Testing Library** + **jsdom** using deterministic test fixtures (no live paid Gemini calls or external database mutations run during CI).

## How to Run Tests

```bash
npm test            # Run the complete Vitest suite once
npm run typecheck   # Strict TypeScript compiler check
npm run lint        # Next.js ESLint check
npm run build       # Verify full production compilation
```

---

## Test Files & Coverage

| Test File | Tests | Scope & What It Covers |
| :--- | :---: | :--- |
| [cost-engine.test.ts](src/__tests__/cost-engine.test.ts) | 14+ | Baseline input/output `BigInt` precision math, multi-workload portfolio aggregation, annual cost, zero requests/tokens, negative/NaN rejection, missing/unknown pricing (`Pricing unavailable`, never `$0`), prompt caching savings, 24h batching savings, **no double-counting** in combined caching + batching, **routing split & rationale**, **Meterline 20% committed capacity**, and excluding deprecated models from alternatives. |
| [extraction-validator.test.ts](src/__tests__/extraction-validator.test.ts) | 11 | Strict Zod validation of structured LLM extraction JSON, malformed JSON rejection, missing `qualityRequirement` regression (never silently defaulted), invalid provider/model mapping, negative counts, out-of-bounds percentages, and multi-workload extraction. |
| [extraction-service.test.ts](src/__tests__/extraction-service.test.ts) | 7 | Server-side `POST /api/extract-workloads` service handler: empty & >5,000-char rejection, Gemini API failure fallback, per-IP rate limiting (`10/min`), daily `$5` budget guard enforcement, and mocked Gemini structured extraction. |
| [day5-auth-workspaces.test.ts](src/__tests__/day5-auth-workspaces.test.ts) | 5 | `401` unauthenticated guard across `/api/workspaces*`, `503` unconfigured Supabase fallback, workspace save/list/get/update/delete CRUD, User A vs. User B cross-user authorization isolation, and duplicate-safe local workload import. |
| [day5-share-reports.test.ts](src/__tests__/day5-share-reports.test.ts) | 3 | `crypto.randomBytes(32)` token generation, SHA-256 `token_hash` verification (raw token never stored), public read-only lookup stripping private fields, invalid/expired/revoked status handling (`404`/`410`), non-owner revoke rejection, and per-IP share lookup rate limiting. |
| [day6-production-hardening.test.ts](src/__tests__/day6-production-hardening.test.ts) | 6+ | Routing & Meterline 20% portfolio aggregation, zero-login lead capture validation + rate limiting + public share creation without leaking PII, open-redirect callback sanitization, `FileBudgetStore` read-only FS fallback, and `Cache-Control: no-store` headers. |
| [dashboard-transformers.test.ts](src/__tests__/dashboard-transformers.test.ts) | 6 | Overview KPI metrics, partial-pricing labeling, chart series exclusion of unknown-price workloads, sorting ascending/descending, billing period scaling, and optimization summaries. |
| [pricing-catalog.test.ts](src/__tests__/pricing-catalog.test.ts) | 6 | Pricing catalog integrity, source URLs, active vs. deprecated model statuses, self-hosted `not_applicable` entries, and unknown Groq/Together records. |
| [workload-schema.test.ts](src/__tests__/workload-schema.test.ts) | 8 | Zod form validation for valid inputs, missing required names/providers, negative request counts, and 0–100 percentage bounds. |
| [workload-storage.test.ts](src/__tests__/workload-storage.test.ts) | 5 | `localStorage` persistence, restore on remount, clearing saved state, and recovery from corrupted JSON payloads. |
| [workload-form.test.tsx](src/__tests__/workload-form.test.tsx) | 5 | Interactive form UI: adding/removing rows, validation error rendering, `localStorage` round-trip persistence, and clear button. |
| [extraction-ui.test.tsx](src/__tests__/extraction-ui.test.tsx) | 3 | Plain-English intake UI: mocked `/api/extract-workloads`, provenance badges, editing/completing extracted fields, preserving manual workloads, and error retry fallback. |
| [results-dashboard-ui.test.tsx](src/__tests__/results-dashboard-ui.test.tsx) | 3 | KPI cards, Recharts rendering, sortable workload cost table, monthly/annual toggle, and optimization panel + zero-login lead capture card. |
| [cost-analysis-ui.test.tsx](src/__tests__/cost-analysis-ui.test.tsx) | 1 | Baseline USD rendering, caching savings, alternatives, pricing limitation disclosures, and unknown/self-hosted warnings. |
| [day5-ui.test.tsx](src/__tests__/day5-ui.test.tsx) | 4 | Read-only `/reports/[token]` view, revoked/expired screens, catalog mismatch banner, `localStorage` retention on failed cloud import, and two-step delete confirmation. |
| [page-sections.test.tsx](src/__tests__/page-sections.test.tsx) | 2 | Responsive header mobile menu toggle and plain-English example insertion + empty validation. |
