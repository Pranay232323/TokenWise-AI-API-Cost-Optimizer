# TokenWise — Product Metrics (`METRICS.md`)

Because engineering teams usually review their AI bills once a quarter (or right after an unexpected invoice spike), **Daily Active Users (DAU) would be the wrong metric to optimize**. Someone using TokenWise every morning isn't realistic — what matters is whether visitors get answers they trust and actually convert into leads.

## North Star Metric
**Qualified High-Savings Reports Saved per Week** — specifically, zero-login lead reports or cloud workspaces saved where detected monthly savings are **`>= $1,000/month`** (or a Meterline walkthrough was requested).

This connects user value directly to business impact: nobody enters their work email and clicks *"request a Meterline call"* unless the cost breakdown looked credible enough to share internally.

## 3 Input Metrics That Drive It
1. **Analyzer Completion Rate (`completed_analyses / landing_visitors`):** Shows whether visitors actually get past workload intake (either via plain-English Gemini extraction or manual input) to see a calculated dashboard.
2. **Report Save & Share Rate (`shared_reports_created / completed_analyses`):** Shows whether engineers trust the numbers enough to export/share `/reports/<token>` with their CTO or finance team.
3. **Share-Link Viral Lift (`new_analyses_from_report_referrer / shared_reports_viewed`):** Tracks how many recipients of a read-only report click through to run their own team's numbers.

## What I Would Instrument First
I'd log 5 lightweight, privacy-safe funnel events (never logging raw prompt descriptions or emails inside analytics):
- `intake_used` (`manual` | `ai_extraction` | `example`)
- `extraction_outcome` (`ok` | `validation_error` | `rate_limited` | `budget_capped`)
- `dashboard_calculated` (`priced_count`, `unavailable_count`, `savings_band`: `<50` | `50_to_1000` | `>=1000`)
- `lead_report_saved` (`savings_band`, `requested_call`, `requested_price_alerts`)
- `public_report_viewed` (`status`: `valid` | `revoked` | `expired`)

## What Number Would Make Me Change Direction
- **If `Analyzer Completion < 25%`:** Typing token counts or even writing descriptions is still too much work. I would immediately build **OpenAI/Anthropic CSV usage export upload** so users can drop in a billing CSV instead of typing.
- **If `Saved Lead Conversion < 5%` on `>= $1,000/mo` runs:** Engineers see big savings numbers but don't trust the cheaper-model quality trade-off (just like `u/alissonidalo` warned about retries eating cheap-model gains). I would add **side-by-side live prompt spot-checking** before asking for an email.
