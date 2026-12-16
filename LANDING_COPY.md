# TokenWise — Landing Copy (`LANDING_COPY.md`)

## Hero Section
- **Headline (5 words):** Stop Overpaying for AI APIs.
- **Subheadline (16 words):** Analyze your LLM workloads, discover cheaper model alternatives, and understand how much your team could save.
- **Primary CTA:** Analyze My AI Costs
- **Secondary CTA:** Explore How It Works

---

## Social Proof Block *(Labeled Mocked — Pre-Launch Illustration Only)*
> **Label: Mocked Social Proof for Landing Preview**
> *"Trusted by 140+ AI engineering teams auditing OpenAI, Anthropic, and Gemini spend before scaling."*
> - **M. Patel, VP Engineering (Series A SaaS):** *"TokenWise spotted that 80% of our ticket tagging didn't need a frontier model—cutting our monthly API bill without touching user-facing chat."* *(Mocked)*
> - **D. Chen, Founding Engineer (DevTools Startup):** *"Turning messy architecture notes into an exact caching + batching breakdown saved us hours of spreadsheet guesswork."* *(Mocked)*

---

## Frequently Asked Questions (FAQ)

1. **Is my data stored?**  
   No login is required to calculate costs. When you use the browser calculator, your workload configuration stays only in your browser's `localStorage` (`tokenwise.workloads.v1`). Plain-English descriptions sent to `/api/extract-workloads` are validated on the server and forwarded only to Google Gemini without logging workload text to disk. Data is saved to Supabase PostgreSQL only if you explicitly save a cloud workspace or submit your email to generate a shareable report link—and public share URLs strip your email, company name, and account IDs.

2. **How accurate is this?**  
   All dollar math is 100% deterministic (`BigInt` scaled decimal arithmetic against our versioned pricing catalog, currently `v2026-12-14.2` verified `2026-12-14`), never estimated by an LLM. When a model's rate is tier-dependent, enterprise-only, or deprecated without verified public pricing, TokenWise marks it **"Pricing unavailable"** instead of guessing. Variable surcharges (cache-write TTL fees, Gemini cache storage fees, DeepSeek off-peak windows, and Mistral regional +10% endpoints) are explicitly disclosed in the UI.

3. **Do you use AI to calculate prices or savings?**  
   No. AI (`gemini-2.5-flash`) is used exclusively to parse plain-English workload descriptions into editable structured fields (`Provided by you`, `AI inferred`, or `Missing information`). Every cost, caching, batching, routing, and discount calculation runs in deterministic TypeScript code.

4. **How do you avoid double-counting savings?**  
   TokenWise evaluates levers in a strict order: first applying prompt caching to repeated input prefixes, then applying batch discounts only to the remaining uncached input tokens and batchable output tokens, and finally modeling Meterline's 20% committed-capacity discount on remaining spend. Standalone model downgrades and routing are presented separately from caching+batching on the current model.

5. **Can I share the cost breakdown with my CTO or finance team?**  
   Yes. Click **Save & Generate Share Link** below the results dashboard (no login needed) or save a cloud workspace to generate a cryptographic `/reports/<token>` URL. Recipients see a read-only interactive report with a dynamic social preview card—with your email and company name completely stripped.
