# TokenWise — Unit Economics (`UNIT_ECONOMICS.md`)

*(All figures below are directional operating assumptions modeled to evaluate TokenWise as Meterline's free lead-generation funnel.)*

## 1. Value of a Converted Meterline Customer (LTV)
- **Target converted customer profile:** Seed–Series B SaaS team spending **$5,000/month** gross LLM API spend (`$60,000/year`) that routes/commits volume through Meterline.
- **Meterline take-rate / gross margin model:** Meterline purchases wholesale committed capacity and operates a routing gateway, delivering ~20% list savings to the customer while capturing an assumed **15% net gross margin** on routed/committed spend (after upstream token COGS and gateway infra):
  - Monthly gross profit per customer = `$5,000 × 0.80 (post-discount spend) × 0.15` = **$600/month** gross profit (`$7,200/year` GP).
- **Retention assumption:** Typical infrastructure gateway stickiness averages **24 months** (`~4.1%` monthly churn):
  - **Customer LTV** = `$600 × 24` = **$14,400 gross profit** per converted customer.

## 2. Customer Acquisition Cost (CAC) by Channel

| GTM Channel | Direct Cost / Mo | Monthly Qualified Leads | Assumed Lead -> Paid | Paid Customers / Mo | Blended CAC |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Founder / Show HN / X Teardowns** | ~$250 (time + hosting + Gemini `$5/day` cap) | 40 leads | 10% (`4` customers) | 4 | **~$62.50** |
| **Organic SEO & Shared `/reports/` Viral Loop** | ~$150 (`Resend` + Supabase + content) | 60 leads | 10% (`6` customers) | 6 | **~$25.00** |
| **Meterline Outbound / Gateway Benchmarks** | ~$1,500 (AE/SDR follow-up time) | 30 high-spend (`>$1k savings`) leads | 20% (`6` customers) | 6 | **~$250.00** |

Even factoring founder/sales engineering time (`~$2,000/mo` allocated SDR/founder time across 10–16 closed accounts/mo), **blended fully loaded CAC stays around $180–$350**, yielding a **40x+ LTV:CAC** and **< 1 month CAC payback**.

*(Variable cost per TokenWise visitor: deterministic calculation = `$0`; Gemini plain-English extraction capped at `~$0.011/request` max via `dailyBudgetGuard`, so 1,000 AI extractions cost under `$12`.)*

## 3. Funnel Conversion Rates Required for Profitability
With a loaded cost of **~$250** to handle each high-touch sales evaluation call (15-min AE call + 30-min solutions engineer setup):
- **Report Generated -> Email Captured (`Lead`):** Target **15%** (realistic when value is shown *before* asking for email).
- **Email Captured -> Call Booked (among `> $1,000/mo` savings segment):** Target **25%**.
- **Call Booked -> Paying Meterline Customer:** Target **30%**.
- **End-to-End Report-to-Customer Rate:** `0.15 × 0.25 × 0.30` = **1.125%** of leads/reports -> wait: among *email-captured* leads, `0.25 × 0.30` = **7.5%**, so `~13` qualified high-savings leads yield 1 `$14,400`-LTV customer (`$14,400 >> $250` sales-call cost). Even if conversion drops **5x** (to `1.5%` of high-savings email leads), LTV (`$14,400`) still far exceeds sales + infra CAC (`~$1,500`).

## 4. Path to $1M ARR via TokenWise in 18 Months
- Meterline's **$1M ARR** requires roughly **139 active customers** paying an average of **$7,200/year net margin** (or **~21–25 net new customers per quarter** ramping from Month 3 to Month 18, accounting for ~10% annual logo churn -> ~155 gross closes over 18 months).
- **Math for what must be true:**
  - `155` closed customers ÷ `7.5%` (Email -> Call -> Paid) = **~2,067 qualified high-savings (`>$1k/mo`) email leads** over 18 months (**~115 qualified leads/month**).
  - At a `15%` Report-to-Email capture rate, TokenWise needs **~770 completed reports/month** (**~2,500–3,000 monthly visitors**).
  - *Crucial Growth Lever:* Every shared `/reports/<token>` card carries a dynamic OG savings image into Slack, X, and board decks—meaning **a 0.35 viral K-factor** (every 3 shared reports bring 1 new engineering lead back to run their own numbers) cuts paid acquisition reliance to near zero.
