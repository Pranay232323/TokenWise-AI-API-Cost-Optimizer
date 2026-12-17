# TokenWise — Architecture (`ARCHITECTURE.md`)

## 1. System Diagram

```mermaid
flowchart LR
  User["Browser (React + RHF + localStorage)"]
  Intake["POST /api/extract-workloads\n(IP Rate Limit + $5/day Guard)"]
  Gemini["Gemini 2.5 Flash\n(Structured JSON Only)"]
  Engine["BigInt Cost Engine\n(src/lib/calculator/cost-engine.ts)"]
  Dash["Results Dashboard & Recharts\n(Smart CTAs + Lever Breakdown)"]
  LeadApi["POST /api/leads/report\n(Zero-Login Capture + Resend)"]
  Workspaces["Supabase Auth + /workspaces\n(Cloud Workspaces & Share UI)"]
  DB["Supabase Postgres + RLS\n(workspaces, shared_reports, lead_reports)"]
  Public["Public /reports/[token]\n+ Dynamic OG Image (next/og)"]

  User -->|"Plain English <= 5k chars"| Intake
  Intake --> Gemini
  Gemini -->|"Zod Checked + Provenance"| User
  User -->|"Manual or Edited Rows"| Engine
  Engine --> Dash
  Dash -->|"Email + Snapshot"| LeadApi
  Dash <-->|"Optional Sign-In"| Workspaces
  LeadApi -->|"create_lead_shared_report RPC"| DB
  Workspaces -->|"RLS Owner Policies"| DB
  DB -->|"get_shared_report_by_hash RPC"| Public
```

---

## 2. Why I Chose This Stack

- **Next.js 15 App Router + TypeScript:** Gives me SSR public report pages (`/reports/[token]`), dynamic `next/og` social image generation, cookie-backed auth middleware, and Node API routes in one repo without maintaining a separate Express backend.
- **React Hook Form + Zod:** Shares one strict schema across the workload form, `localStorage` recovery, Gemini output parsing, and API request validation.
- **Google Gemini 2.5 Flash (`@google/genai`):** Fast and cheap enough for parsing messy workload descriptions into JSON, while strictly quarantined away from pricing calculations.
- **Supabase Postgres + RLS (`@supabase/ssr`):** Gives real PostgreSQL persistence, Row Level Security, and built-in email auth out of the box without managing a custom auth/token database.
- **Pure `BigInt` Calculation Layer + Recharts:** Keeps dollar arithmetic exact (`10^-12` scale) and lets every chart read from one pure transformer file (`src/lib/dashboard/transformers.ts`).

---

## 3. Data Flow: Plain-English Input to Final Report

1. **Untrusted Input -> Validated JSON:** A visitor writes a description (`<= 5,000` chars) and submits it to `POST /api/extract-workloads`. The server checks IP rate limits and reserves worst-case budget before sending the text inside `<untrusted_workload_description>` delimiters to Gemini 2.5 Flash.
2. **User Review Before Math:** Gemini's response is parsed with Zod. Anything missing (especially `qualityRequirement`) stays flagged as missing/inferred in `ExtractionReviewPanel` until the user edits and confirms it into the main form (persisted in `localStorage`).
3. **Deterministic Cost Calculation:** `calculatePortfolioCost` computes monthly/annual baseline USD spend, standalone caching, standalone 24h batching, ordered combined caching+batching, quality-aware routing (`40/60` or `60/40`), Meterline `-20%` committed capacity, and top 3 compatible alternatives.
4. **Saving & Sharing:** Either the visitor submits their email under the results (`POST /api/leads/report`) or signs in to save a cloud workspace (`/api/workspaces`). Both generate a 256-bit random token, store only its `SHA-256` hash in Postgres, and serve `/reports/<token>` (plus a dynamic PNG OG card) via `get_shared_report_by_hash`, stripping email, company, and user IDs.

---

## 4. How I Keep LLM Cost and Latency Bounded

- **Model & Output Caps:** Using `gemini-2.5-flash` with a strict `responseSchema` keeps JSON decoding fast (usually 1–3s) with capped output tokens and at most one transient retry.
- **Input Size & Rate Limits:** Descriptions over `5,000` characters are rejected immediately before touching Gemini, and `InMemoryIpRateLimiter` caps callers at `10` requests/minute and `30` requests/hour per IP.
- **Hard `$5/day` Budget Guard (`DailyBudgetGuard`):** Reserves conservative worst-case spend (`~$0.01114`/call) up front (`250` requests/day max, `$5.00/day` hard stop), then reconciles against actual Gemini usage metadata. On Vercel, `FileBudgetStore` writes to `os.tmpdir()` and retains an in-memory fallback if disk writes hit read-only restrictions.
- **No LLM Calls on Edits:** Editing numbers, toggling Monthly/Annual, or sorting costs `0` tokens and runs locally in under `2ms`.

---

## 5. Project Structure

```text
supabase/migrations/   # Initial RLS schema, grants, lead_reports & lookup RPCs
src/app/               # App Router pages, API routes, /reports/[token] + OG image
src/components/        # Workload form, extraction review, dashboard, auth & cloud bars
src/config/            # Versioned pricing catalog (v2026-12-14.2) & provider list
src/lib/calculator/    # Pure BigInt cost engine & precision helpers
src/lib/dashboard/     # Pure chart, table & KPI view-model transformers
src/lib/extraction/    # Gemini client, prompt templates & response validator
src/lib/security/      # Daily budget guard, IP rate limiter & SHA-256 token helpers
src/lib/workspaces/    # RLS-scoped Supabase queries & API route helpers
src/lib/leads/         # Zero-login lead capture persistence & Resend wrapper
src/schemas/           # Zod schemas shared across UI and API routes
```

---

## 6. What I Would Change to Handle 10,000 Reports a Day

Right now, `InMemoryIpRateLimiter` and `FileBudgetStore` (`/tmp`) work great for low-traffic demos, but at `10,000` reports/day across multiple Vercel serverless instances:

1. **Move rate limits & the `$5/day` counter to Upstash Redis (or an atomic Supabase RPC):** Each serverless container currently has its own memory and `/tmp`. A central Redis sliding window guarantees global accuracy across concurrent cold starts.
2. **Offload Resend emails to a background queue:** Instead of awaiting Resend's HTTP call inside `POST /api/leads/report`, I'd push email jobs to QStash or Inngest so saving a report responds in `< 150ms` even if the email provider slows down.
3. **Cache valid OG images at the CDN edge:** `/reports/[token]/opengraph-image` currently runs Node rendering per request. Caching `valid` responses for `10–60` minutes with `s-maxage` keeps repeat Slack/X crawls off the database.
4. **Move the pricing catalog out of static TypeScript:** At scale, store verified model rates in a versioned Postgres/Edge Config table updated by an automated weekly pricing check rather than waiting on git deploys.
