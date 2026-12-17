# TokenWise — AI API Cost Optimizer

TokenWise is a free web app I built for startup engineers, tech leads, and founders who want to see where their LLM API budget is actually going before their monthly OpenAI or Anthropic bill surprises them. You describe your AI workloads in plain English (or fill in the form), and TokenWise computes deterministic monthly/annual USD spend across models along with realistic caching, 24-hour batching, small-model routing, and Meterline committed-capacity savings.

---

## Live Deployment, Screenshots & Demo

- **GitHub Repo:** `https://github.com/Pranay232323/TokenWise-AI-API-Cost-Optimizer`
- **Live URL:** https://tokenwise-optimizer.vercel.app/
- **Demo Video (60–90s):** https://youtu.be/vIcSbtPgQBY

### Screenshots

#### 1. Plain-English Workload Intake (Gemini Extraction)
![Plain-English AI Intake](public/screenshots/1-plain-english-intake.png)

#### 2. Results Dashboard & Recharts Analytics
![Dashboard Charts](public/screenshots/2-dashboard-charts.png)

#### 3. Optimization Levers (Caching, Batching, Routing & Meterline -20%)
![Optimization Levers](public/screenshots/3-optimization-levers.png)

#### 4. Public Read-Only Shared Report (`/reports/[token]`)
![Public Shared Report](public/screenshots/4-public-shared-report.png)

#### 5. Zero-Login Report Saving & Share Link Generation
![Lead Capture and Share Link](public/screenshots/5-lead-capture-share.png)

---

## What It Does

- **Workload Input:** Add multiple LLM workloads (chat, classification, summarization, coding, RAG, or agentic tasks) across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq, Together AI, and Self-Hosted baselines. Everything auto-saves in `localStorage`.
- **Plain-English AI Intake:** Paste a rough note like *"40k support chats a month, 2k input tokens, 200k ticket tags"* and Gemini (`gemini-2.5-flash`) turns it into structured rows for you to review first. Unspecified quality preferences are flagged as missing instead of silently guessed.
- **Deterministic Cost Engine:** Uses pure `BigInt` math (`10^-12` internal scale) against verified rates in `src/config/pricing-catalog.ts` (`v2026-12-14.2`, verified `2026-12-14`). Models prompt caching, batch pricing, smart routing (`40/60` or `60/40`), Meterline `-20%` committed capacity, and top 3 compatible alternatives without double-counting levers.
- **Dashboard & Smart CTAs:** Interactive Recharts charts, sortable cost table, monthly/annual toggle, partial-pricing banners when rates are unverified, a Meterline call CTA when savings pass `$1,000/mo`, and an honest price-drop alert form when headroom is under `$50/mo`.
- **No-Login Save & Share + Optional Cloud Workspaces:** Enter your email after seeing results to save the snapshot to Supabase (`lead_reports`) and get a read-only `/reports/<token>` link (with dynamic Open Graph cards and stripped PII). Returning users can also sign in with Supabase Auth to manage named cloud workspaces at `/workspaces`.

---

## Tech Stack

- **Frontend & API:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, shadcn/ui, Lucide icons, Recharts
- **Forms & Validation:** React Hook Form + Zod
- **LLM Intake:** `@google/genai` (`gemini-2.5-flash`, extraction only — never used for pricing math)
- **Backend & Auth:** Supabase PostgreSQL, Row Level Security (`@supabase/ssr`), Resend (optional report emails)
- **Testing & CI:** Vitest, Testing Library, GitHub Actions (`.github/workflows/ci.yml`)

---

## Decisions (5 Trade-Offs I Made)

1. **Keeping the LLM out of pricing math (`BigInt` engine instead of AI recommendations):**  
   Early on it was tempting to ask Gemini for both workload extraction and cheaper alternatives. I dropped that fast because LLMs make up outdated prices and get arithmetic wrong. Keeping all dollar math in TypeScript with `BigInt` (`10^-12` scale) made the code a little longer (`precision.ts`), but every number is exact and testable.
2. **Showing `"Pricing unavailable"` instead of guessing averages:**  
   Checking official provider docs showed real gaps: `gpt-4o` and `o3-mini` have shutdown/deprecation notices, Groq's Llama tiers are enterprise-only (`Contact Sales`), and `gpt-4.1` docs show conflicting tier rates. Instead of inventing `$0` or fake midpoints, I mark those `unknown` / `unavailable`, keep deprecated models out of recommendations, and label partial totals clearly.
3. **SHA-256 hashed tokens + `SECURITY DEFINER` RPC instead of public table `SELECT`:**  
   Anyone with a share URL should be able to view a report without logging in, but opening `SELECT` on `shared_reports` or `lead_reports` to `anon` would expose emails or let people enumerate links. Storing only `SHA-256` hashes and reading through `get_shared_report_by_hash` took an extra SQL migration, but guarantees emails and company names never leak.
4. **Adding zero-login lead capture alongside full Supabase workspaces:**  
   I initially built full email/password login and `/workspaces` on Day 5, then realized cold visitors arriving from Hacker News or Reddit will bounce if forced to create a password just to save a result. Adding a zero-login email card right under the dashboard (`POST /api/leads/report`) solved the top-of-funnel drop while keeping multi-workspace accounts for repeat users.
5. **Evaluating levers in strict order instead of adding savings together:**  
   If you add 50% caching + 50% batching + 70% downgrade savings naively, you end up promising impossible 100%+ savings. TokenWise runs caching first, applies batching only to uncached tokens, and layers Meterline's 20% discount on what remains — keeping model swaps and routing in separate comparison blocks.

---

## Quick Start (Run Locally)

1. Install packages:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your keys:
   ```env
   GEMINI_API_KEY=                   # Server-only Google Gemini API key
   NEXT_PUBLIC_SUPABASE_URL=         # Your Supabase Project URL (do not include /rest/v1/)
   NEXT_PUBLIC_SUPABASE_ANON_KEY=    # Supabase anon/publishable key
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   RESEND_API_KEY=                   # Optional: outbound email delivery via Resend
   ```
3. Run both SQL migrations inside Supabase **SQL Editor**:
   - `supabase/migrations/202612160001_initial_schema.sql`
   - `supabase/migrations/202612160002_lead_reports.sql`
4. In Supabase **Authentication -> URL Configuration**, set **Site URL** to `http://localhost:3000` and add `http://localhost:3000/**` to **Redirect URLs**.
5. Start the dev server:
   ```bash
   npm run dev
   ```

---

## Running Tests

```bash
npm test          # Run all 16 Vitest files (89 tests)
npm run typecheck # Run TypeScript check
npm run lint      # Run ESLint
npm run build     # Run Next.js production build
```

---

## Deploying to Vercel

1. Push the latest `main` branch to GitHub and make sure `.github/workflows/ci.yml` passes green.
2. Import the repo in [Vercel](https://vercel.com/new) and add `GEMINI_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_APP_URL`, and optional `RESEND_API_KEY` in Project Environment Variables.
3. Deploy, copy your live `https://*.vercel.app` URL, update `NEXT_PUBLIC_APP_URL` in Vercel (then redeploy), and add `https://<your-app>.vercel.app/**` to Supabase **Authentication -> URL Configuration**.

---

## Known Limitations

- Rate limiting (`InMemoryIpRateLimiter`) and the `$5/day` Gemini budget guard (`FileBudgetStore` using `/tmp`) run per warm serverless instance on Vercel rather than across a global Redis store (details in [ARCHITECTURE.md](ARCHITECTURE.md)).
- Pricing is a static snapshot (`v2026-12-14.2`, verified `2026-12-14`) and excludes Anthropic TTL cache-write fees, Gemini cache storage fees, DeepSeek off-peak UTC discounts (uses conservative peak rates), and Mistral `+10%` regional surcharges.
- Supabase's default unconfigured mailer caps outbound auth emails at ~2/hour until you connect custom SMTP.
