# TokenWise — Product Metrics & Analytics (`METRICS.md`)

*(Designed for an episodic, high-intent B2B lead-generation tool used quarterly/semi-annually — NOT a daily-habit app.)*

## 1. North Star Metric
**Qualified High-Savings Leads Captured per Week** (`reports saved with email where detected monthly savings >= $1,000/month OR Meterline call requested`).

- *Why this (and NOT Daily Active Users)?* Engineers do not audit LLM bills every morning; they use TokenWise **1–4 times a year** (before scaling, after a shock invoice, or during quarterly vendor reviews). Measuring DAU or session frequency rewards noisy toy usage and hides failure. Qualified high-savings leads directly measure whether TokenWise delivered believable, transparent value and surfaced a real pipeline customer for Meterline.

## 2. Three Input Metrics That Drive the North Star
1. **Analyzer Completion Rate:** `%` of landing visitors who run at least one valid priced workload analysis (`workload_calculated / landing_pageview`). Measures friction in plain-English intake (`POST /api/extract-workloads`) vs. manual form completion.
2. **Shareable Report Generation Rate:** `%` of calculated dashboards saved into a public `/reports/<token>` URL (either zero-login lead capture or authenticated cloud workspace). Measures whether users trust the numbers enough to send them to their CTO/finance lead.
3. **High-Intent Viral Coefficient (`K-factor`):** New visitors arriving via shared `/reports/<token>` pages who subsequently run their own workload calculation (`new_runs_from_report_referrer / total_shared_reports`). Measures the organic growth loop without paid ads.

## 3. What We Would Instrument First
1. **Funnel Telemetry Events (Privacy-Safe, No Prompt Text Logged):**
   - `intake_mode_selected` (`manual` | `ai_extraction` | `example_loaded`)
   - `extraction_completed` (`success` | `validation_failed` | `budget_capped` | `rate_limited`, plus workload count — never raw prompt strings)
   - `cost_dashboard_rendered` (`priced_count`, `unavailable_count`, `savings_band`: `<50` | `50_to_1000` | `>=1000`)
   - `lead_report_submitted` (`savings_band`, `wants_meterline_call`, `wants_price_drop_alerts`)
   - `public_report_viewed` (`status`: `valid` | `revoked` | `expired` | `not_found`, plus `referrer_source`)
   *(Using an event table in Supabase or lightweight PostHog with strict PII scrubbing.)*

## 4. What Number Would Make Us Change Direction
- **Trigger to pivot intake/UX (`Analyzer Completion < 25%`):** If fewer than 1 in 4 visitors complete even one workload calculation, manual token fields + intake friction are still too high — we would prioritize **OpenAI/Anthropic CSV usage export upload** (Zero-typing import) ahead of everything else.
- **Trigger to rethink trust/offer (`Report-to-Email < 5%` despite `>= $1,000/mo` savings):** If engineers see `$1k+` estimated savings yet refuse to enter their email or book a call, they either distrust the model quality assumptions or perceive Meterline as spammy — we would add **live side-by-side prompt spot-checking** (`current model vs. recommended smaller model`) to prove quality before asking for email.
