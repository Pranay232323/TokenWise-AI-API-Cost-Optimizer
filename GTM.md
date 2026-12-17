# TokenWise — Go-To-Market Plan (`GTM.md`)

## Who This Is For
I'm targeting the **Head of Engineering, CTO, or Founding Engineer** at a **Seed to Series B B2B SaaS company (10–80 people)** already running at least two AI features in production (like a support copilot, ticket classifier, or RAG search) and spending roughly **$2,000–$25,000/month** on OpenAI or Anthropic. Hobbyists spending `$20/month` won't ever buy committed capacity from Meterline, and giant enterprises already have multi-year procurement deals. Growth-stage startups actually care when LLM bills eat into gross margin.

## The Trigger Moment
Usually, a team ships an AI feature using whatever frontier model felt easiest during prototyping. A few weeks later, usage grows, someone opens the **OpenAI Usage Dashboard** or **Anthropic Console**, and sees a `$4,500+` monthly run-rate — often driven by sending huge un-cached system prompts and simple tagging jobs to the flagship endpoint. At that moment they search Google or Reddit for *"reduce OpenAI API cost without losing quality"* or *"Anthropic prompt caching calculator"*.

## Where They Hang Out Online
- **Hacker News (`news.ycombinator.com`):** Threads breaking down real inference invoices and caching vs. self-hosting math.
- **Newsletters:** *Latent Space*, *Pragmatic Engineer*, and *Ben's Bites* — channels engineering leads actually skim weekly.
- **Communities & X:** *Latent Space Discord*, *LangChain / LlamaIndex Discords*, `r/SaaS`, `r/LLMDevs`, and X/Twitter engineering builders who share billing screenshots openly.

## Getting the First 100 Users in 30 Days ($0 Ad Budget)
1. **Days 1–7 — Public Cost Teardowns (Goal: ~35 users):** Take 3 common production patterns (e.g., 40k support chats + 200k nightly ticket tags), run them through TokenWise, and post short transparent breakdowns on X and LinkedIn linking straight to live shared `/reports/<token>` URLs so readers can tweak the numbers themselves.
2. **Days 8–14 — Show HN & Reddit Breakdown Posts (Goal: ~40 users):** Post a grounded **"Show HN"** and technical write-up explaining why TokenWise refuses to use LLMs for pricing math and shows `"Pricing unavailable"` instead of guessing rates. Developers click tools that admit edge cases honestly.
3. **Days 15–30 — Open Pricing Reference Repo (Goal: ~25 users):** Share our audited `PRICING_SOURCES.md` markdown sheet on GitHub/dev forums with a link to test your own workload interactively on TokenWise.

## One Distribution Channel Only Meterline Could Use
Meterline already routes real committed volume across LLM providers. That means Meterline can publish a quarterly **"Production LLM Spend Benchmark"** from anonymized gateway traffic (e.g., what % of classification calls can safely route down) and include a direct *"Audit your current bill in 60 seconds with TokenWise"* link in every outbound sales follow-up and onboarding email.

## What Good Week-1 Numbers Look Like
- **300+** unique visitors
- **120+** completed workload calculations (`>= 40%` analyzer completion)
- **35+** public `/reports/<token>` links created
- **15+** saved email leads (`>= 12%` of completed runs), including **3–5 qualified teams** spending `>= $2,000/month` booking a Meterline call
