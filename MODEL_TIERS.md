# TokenWise — Model Quality Tiers (`MODEL_TIERS.md`)

Instead of asking an LLM to guess which model is "good enough", TokenWise assigns each catalog entry a quality tier (`frontier`, `balanced`, or `economy`) and explicit task tags (`chat`, `classification_extraction`, `summarization`, `code_generation`, `rag_qa`, `agentic_multistep`).

## How Tiers Map to Recommendations & Routing

| Quality Requirement Selected | Allowed Candidate Models | Standalone Routing Split |
| :--- | :--- | :--- |
| **Must stay frontier** | `frontier` only | Off (`0/100`) — keeps all requests on frontier |
| **Good enough is fine** | `frontier`, `balanced` | `40%` routed to small/balanced model, `60%` retained on current |
| **Cheapest that works** | `frontier`, `balanced`, `economy` | `60%` routed to small/balanced model, `40%` retained on current |

Deprecated models (`gpt-4o`, `gpt-4o-mini`, `o3-mini`, `gemini-2.5-flash-lite`, etc.) are filtered out (`availabilityStatus === "active"`), so TokenWise never recommends migrating to a model scheduled for shutdown.

---

## Active Tier Placements & Sources

### Frontier Tier
- **Google Gemini — `gemini-2.5-pro`** (all 6 task types) — https://ai.google.dev/gemini-api/docs/models & https://lmarena.ai/leaderboard
- **Mistral — `mistral-large-latest`** (all 6 task types) — https://docs.mistral.ai/getting-started/models/models_overview/
- **DeepSeek — `deepseek-v4-pro`** (all 6 task types) — https://api-docs.deepseek.com/

### Balanced / Mid-Tier
- **Anthropic — `claude-sonnet-4`** (all 6 task types; balanced cost/performance tier below Opus) — https://docs.anthropic.com/en/docs/about-claude/models/overview
- **Google Gemini — `gemini-2.5-flash`** (all 6 task types) — https://ai.google.dev/gemini-api/docs/models
- **Mistral — `codestral-latest`** (`code_generation` and `chat` only) — https://docs.mistral.ai/capabilities/code_generation/
- **Together AI — `Qwen/Qwen2.5-72B-Instruct-Turbo`** (all 6 task types) — https://docs.together.ai/docs/serverless-models
- **Groq — `openai/gpt-oss-120b`** (`balanced`, currently excluded from dollar math while pricing status is `unknown`) — https://console.groq.com/docs/models

### Economy / Small Tier
- **Anthropic — `claude-haiku-4-5`** (all 6 task types) — https://docs.anthropic.com/en/docs/about-claude/models/overview
- **Mistral — `mistral-small-latest`** (all non-agentic tasks; excluded from `agentic_multistep`) — https://docs.mistral.ai/getting-started/models/models_overview/
- **DeepSeek — `deepseek-flash`** (all 6 task types) — https://www.deepseek.com/en/platform/

---

## Judgment Calls

1. **Keeping small models out of `agentic_multistep`:** Smaller endpoints like `mistral-small-latest` tend to fail strict multi-step tool-calling schemas more often, so I restricted them to single-turn chat, classification, summarization, coding, and RAG.
2. **Restricting `codestral-latest` to coding and chat:** Codestral is built for code completion and dev chat, so it shouldn't show up as a general ticket-tagging or RAG replacement.
3. **Never claiming "drop-in" quality equivalence:** Public benchmarks don't guarantee a smaller model passes your exact prompt. Every alternative card explicitly warns that benchmark/prompt testing is needed before switching.
