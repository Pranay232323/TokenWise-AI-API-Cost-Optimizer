# TokenWise — Unit Economics (`UNIT_ECONOMICS.md`)

*(These numbers are rough operating estimates to check whether a free calculator makes financial sense as Meterline's lead-gen funnel.)*

## What a Converted Customer Is Worth (LTV)
Suppose a typical Seed–Series B team converting through TokenWise spends **$5,000/month** gross on LLM APIs (`$60,000/year`). Meterline gives them ~20% savings off list rates using wholesale committed capacity + routing (`$4,000/month` customer spend). If Meterline nets an assumed **15% gross margin** on that spend after upstream token COGS and gateway infrastructure:
- **Monthly gross profit per customer:** `$4,000 × 0.15` = **$600/month** (`$7,200/year`).
- Assuming an average **24-month retention** (sticky routing/billing infra once integrated):
  - **Customer LTV:** `$600 × 24` = **$14,400 gross profit**.

## CAC by Acquisition Channel
TokenWise itself is cheap to run: deterministic calculations cost `$0`, and our `$5/day` Gemini budget cap keeps extraction spend under `~$150/month` worst-case even under heavy usage. Most cost is engineering/sales time:

| Channel | Est. Monthly Cost | Qualified High-Spend Leads | Lead -> Customer | New Customers / Mo | Rough CAC |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **X Teardowns & Show HN** | ~$250 (hosting + content time) | 40 | 10% | 4 | **~$63** |
| **Organic SEO & Shared `/reports/` Links** | ~$150 (Supabase + Resend + maintenance) | 60 | 10% | 6 | **~$25** |
| **Meterline Outbound / Gateway Benchmarks** | ~$1,500 (founder/AE follow-up time) | 30 (`>$1k savings`) | 20% | 6 | **~$250** |

Even after adding `~$2,000/month` of sales-engineering time across 12–16 closes, **blended CAC sits around $200–$350**, giving a **40x+ LTV:CAC** and under 1-month payback.

## Required Conversion Rates to Stay Profitable
If handling a live sales walkthrough + pilot onboarding costs Meterline roughly **$250** per booked call in team time:
- **Report Run -> Email Captured:** `15%` (high because results render *before* asking for email)
- **Email Lead (in the `> $1k/mo` savings tier) -> Call Booked:** `25%`
- **Call Booked -> Paying Customer:** `30%`

Among qualified email leads, `0.25 × 0.30` = **7.5% close rate** (`~13` email leads per closed customer). One `$14,400` LTV customer easily covers `~3` sales calls (`$750`) plus infra costs. Even if real conversion drops to **2%** (`1 in 50` qualified leads), unit economics stay strongly positive.

## Path to $1M ARR in 18 Months
- Reaching **$1M ARR** (`~$1M/year` net margin to Meterline) requires roughly **139 active customers** at `$7,200/year` GP each — or around **155 gross closes over 18 months** accounting for ~10% annual churn (**~25 new accounts/quarter** once ramped).
- Working backward at a `7.5%` email-to-paid conversion rate:
  - `155 ÷ 0.075` = **~2,067 qualified `> $1k/mo` email leads** over 18 months (**~115 leads/month**).
  - At `15%` report-to-email capture, TokenWise needs **~770 completed reports/month** (~2,500–3,000 monthly visitors).
- That works without paid ads if **shared `/reports/<token>` URLs** (and their dynamic OG savings preview cards) bring even `0.3` new visitors per shared report when teams drop links into Slack or investor updates.
