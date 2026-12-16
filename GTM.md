# TokenWise — Go-To-Market Plan (`GTM.md`)

## 1. Exact Target User
- **Title & Stage:** **Head of Engineering, CTO, or Founding Engineer** at a **Seed to Series B B2B SaaS startup (10–80 employees)** running 2+ production LLM features (support copilot, document extraction, RAG search, or nightly batch classification) with **$2,000–$25,000/month** in unoptimized OpenAI/Anthropic bills.
- *Why not "AI startups" broadly?* Hobbyists spend `<$50/month` and won't convert to committed capacity; Fortune 500 enterprises already have 12-month procurement contracts. Seed–Series B teams feel immediate margin pressure right before a board meeting or pricing tier change.

## 2. The Exact Trigger Moment
Two days after shipping a new feature or launching on Product Hunt, the founder opens their **OpenAI Usage Dashboard** or **Anthropic Console** and sees a surprise **$4,500+ monthly run-rate** (up 3x month-over-month), mostly from sending huge repeated system prompts and bulk classification jobs to a frontier chat endpoint. They immediately search Google/Perplexity/Reddit for:
- *"how to reduce OpenAI API costs without hurting quality"*
- *"Anthropic prompt caching savings calculator"*
- *"Claude Sonnet vs Gemini Flash cost comparison 2026"*

## 3. Where They Spend Time Online
- **Hacker News (`news.ycombinator.com`):** Threads comparing LLM inference bills, latency vs. cost trade-offs, and Show HN launches.
- **Technical Newsletters:** *Latent Space*, *Ben's Bites*, *TLDR AI*, and *Pragmatic Engineer* (engineering-leadership and infrastructure sponsorships/mentions).
- **Communities & Discords:** *Latent Space Discord*, *AI Engineer / LangChain / LlamaIndex community Discords*, `r/LocalLLaMA`, `r/SaaS`, and **X/Twitter lists** following builders like Simon Willison, Swyx, and infrastructure founders sharing real API invoice screenshots.

## 4. Concrete Plan for First 100 Users in 30 Days ($0 Paid Budget)
1. **Days 1–7 — Public "Invoice Teardown" Series (Target: 35 users):** Publish 3 concrete cost-teardown threads on X and LinkedIn using real public example workloads (e.g., *"40k support chats + 200k nightly ticket tags: how caching + 24h batch + small-model routing drops spend from ~$X to ~$Y"*), linking each teardown directly to a pre-filled **live TokenWise public share URL** (`/reports/<token>`).
2. **Days 8–14 — Show HN & Engineering Communities (Target: 40 users):** Launch **"Show HN: TokenWise – Deterministic LLM API Cost & Caching/Routing Calculator"** emphasizing transparency (zero LLM guessing on pricing math, explicit exclusions for Anthropic TTL writes and Gemini storage fees, open pricing sources). Share in Latent Space and LangChain/Vercel engineering channels where founders debug API bills.
3. **Days 15–30 — Open-Source Pricing & Comparison Templates (Target: 25 users):** Publish a lightweight GitHub repo / blog breakdown of TokenWise's verified pricing matrix (`PRICING_SOURCES.md`) with a `"Test your own stack interactively"` link back to TokenWise.

## 5. One Distribution Channel Only Meterline Could Use
- **Anonymized Benchmark Co-Marketing from Meterline's Routing Gateway:** Because Meterline already routes real committed traffic across providers, Meterline can publish a monthly *"State of Production LLM Spend"* report showing real aggregate token ratios (e.g., *"62% of classification prompts exceed frontier token budgets unnecessarily"*), embedding **"Run your stack against this benchmark in TokenWise"** directly inside Meterline's customer onboarding, invoice emails, and sales follow-ups.

## 6. What Good Week-1 Numbers Look Like
- **300+** unique visitors arriving on `/`
- **120+** completed workload analyses (`>= 40%` calculation completion rate)
- **35+** generated public share URLs (`/reports/<token>`) shared internally with CTOs/finance leads
- **15+** captured lead emails (`>= 12%` report-to-email conversion), including **3–5 qualified teams** spending `>= $2,000/month` booking a Meterline capacity call
