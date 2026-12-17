# Customer Conversations (`CUSTOMER_CONVERSATIONS.md`)

> Per the assignment integrity rules, only real conversations with people who pay for LLM APIs are recorded below. No quotes or interviews have been invented.

---

## Conversation 1 — `u/alissonidalo` (Founder @ ailin)
- **Role & Company Stage:** Founder building Collective Intelligence infrastructure and enterprise AI (`ailin`)
- **Approximate Monthly LLM Spend:** Multi-model paid production API usage *(exact dollar figure not disclosed)*
- **Direct Quotes (5):**
  1. *"The metric that actually changed my decisions was cost per successful task, not cost per token."*
  2. *"A cheap model that needs three retries and a human fix often ends up more expensive than a pricier one that passes first try."*
  3. *"I keep a small set of real tasks with pass conditions, run each candidate model on the same set, and log total spend divided by passes."*
  4. *"To save you a round, the three numbers I would want in your estimator are retries per task, human fix time when the output is almost right, and latency at the 95th percentile, not the average."*
  5. *"Token price is the easy part. The expensive part is a cheap model that needs a second pass and a person watching it, and that never shows up in a per token table."*
- **Most Surprising Thing They Said:**  
  Per-token tables actively mislead teams when cheaper models fail edge cases or silently add retries, human review time, and tail (`p95`) latency. Tracking total API spend divided by passing evaluations flipped their downgrade logic toward keeping pricier models where pass-rate dropped.
- **What It Changed in TokenWise:**  
  Reinforced our decision to enforce strict Quality Requirements (`Must stay frontier` / `Good enough` / `Cheapest that works`), block tiny economy models from `agentic_multistep` recommendations, and surface explicit evaluation caveats on every alternative card rather than recommending low `$/1M` rates blindly. Also added **retry multiplier / cost-per-passed-task** and **`p95` latency sensitivity** to TokenWise's post-MVP roadmap.

---

## Outreach Status for Conversations 2 & 3 *(Honest Disclosure)*
- **Outreach Conducted:** Sent structured interview requests across Reddit (`r/SaaS`, AI builder threads), developer Discord communities, LinkedIn, and indie AI product makers during the submission window.
- **Outcome Before Deployment:** Received 1 in-depth paid-API founder conversation (`u/alissonidalo` above) in time for deployment; no additional paid-API developers responded before this update.
- **Peer Check Note:** Several college peers who built AI projects used consumer free-tier Google AI Pro plans rather than paid per-token API keys and were intentionally excluded here so every entry remains strictly accurate to paid API usage.
