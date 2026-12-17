# TokenWise — Landing Copy (`LANDING_COPY.md`)

## Hero Copy
- **Hero Headline (5 words):** Stop Overpaying for AI APIs.
- **Subheadline (16 words):** Analyze your LLM workloads, discover cheaper model alternatives, and understand how much your team could save.
- **Primary CTA:** Analyze My AI Costs

---

## Social Proof *(Mocked Example Block — Labeled Clearly)*
> **Note: Mocked Social Proof for Landing Preview**
> *"Used by 140+ engineering teams to audit OpenAI, Anthropic, and Gemini spend before scaling."*
> - **M. Patel, VP Engineering (Series A SaaS):** *"TokenWise showed us our ticket-tagging pipeline didn't need a frontier chat model, cutting our monthly bill without touching customer-facing replies."* *(Mocked)*
> - **D. Chen, Founding Engineer (DevTools):** *"Turning rough architecture notes into an actual caching and batching breakdown saved us hours of messy spreadsheet math."* *(Mocked)*

---

## FAQ

1. **Is my data stored?**  
   No login is needed to run calculations. Your manual workload entries stay only inside your browser's `localStorage` (`tokenwise.workloads.v1`). Plain-English notes sent to Gemini aren't logged to disk by our server. Data is only saved in Supabase Postgres if you intentionally submit your email to save/share a report or sign into an account—and public `/reports/<token>` URLs completely strip your email and company name.

2. **How accurate is this?**  
   All calculations run deterministically in TypeScript (`BigInt` decimal math) using official provider rates (`v2026-12-14.2`, verified `2026-12-14`)—never guessed by an LLM. When a model's price is enterprise-only, deprecated, or ambiguous, TokenWise prints **"Pricing unavailable"** instead of pretending it's `$0`. Excluded variable charges (cache-write TTL fees, Gemini cache storage, DeepSeek off-peak windows, and Mistral regional `+10%` surcharges) are clearly listed below the dashboard.

3. **Does an AI choose the savings or calculate the prices?**  
   No. Gemini 2.5 Flash only converts plain-English notes into editable form rows and marks anything unmentioned as `AI inferred` or `Missing information`. Every cost, caching, batching, routing, and discount number comes strictly from deterministic code.

4. **How do you prevent double-counting savings?**  
   TokenWise applies levers in order: prompt caching first on repeated input prefixes, then 24-hour batching only on remaining uncached tokens, and Meterline's 20% committed discount on what's left. Model swaps and routing (`40/60` or `60/40`) are shown as separate standalone comparisons so savings aren't stacked past 100%.

5. **Can I share the cost breakdown without making my team sign up?**  
   Yes. Click **Save & Generate Share Link** under the dashboard to create a public read-only `/reports/<token>` page with a social preview card—zero login required and zero personal details shown.
