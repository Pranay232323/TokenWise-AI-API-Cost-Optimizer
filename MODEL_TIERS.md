# TokenWise — Model Quality Tiers & Compatibility Rules

Recommendations in [cost-engine.ts](src/lib/calculator/cost-engine.ts) never rely on an LLM or arbitrary labels. Each active model is assigned an explicit quality tier (`frontier`, `balanced` / mid-tier, or `economy` / small) and supported task categories (`chat`, `classification_extraction`, `summarization`, `code_generation`, `rag_qa`, `agentic_multistep`).

## 1. Tier Definitions & Compatibility Policy

| User Quality Requirement | Eligible Candidate Tiers | Routing Split (Standalone) |
| :--- | :--- | :--- |
| **Must stay frontier** | `frontier` only | Disabled (`0/100`) — never downgrades below frontier |
| **Good enough is fine** | `frontier`, `balanced` | `40%` small/balanced model / `60%` current model |
| **Cheapest that works** | `frontier`, `balanced`, `economy` | `60%` small/balanced model / `40%` current model |

> **Important Guardrail:** Deprecated models (`gpt-4o`, `gpt-4o-mini`, `o3-mini`, `gemini-2.5-flash-lite`, etc.) are filtered out (`availabilityStatus === "active"`) so TokenWise never recommends shutting-down endpoints even if their prices remain in the catalog for historical baseline analysis.

---

## 2. Active Quality Tier Placements by Task Type

### Frontier Tier
- **Google Gemini — `gemini-2.5-pro`** (All 6 tasks: chat, classification/extraction, summarization, code generation, RAG/Q&A, agentic multi-step)
  - *Source:* Google Gemini Models Overview & Reasoning/Coding documentation — https://ai.google.dev/gemini-api/docs/models & public community consensus on https://lmarena.ai/leaderboard
- **Mistral — `mistral-large-latest`** (All 6 tasks)
  - *Source:* Mistral Models Overview — https://docs.mistral.ai/getting-started/models/models_overview/
- **DeepSeek — `deepseek-v4-pro`** (All 6 tasks)
  - *Source:* DeepSeek Platform & Model Docs — https://api-docs.deepseek.com/

### Mid-Tier (`balanced`)
- **Anthropic — `claude-sonnet-4`** (All 6 tasks)
  - *Source:* Anthropic Claude Model Comparison (`Opus` flagship vs. `Sonnet` balanced performance/cost tier) — https://docs.anthropic.com/en/docs/about-claude/models/overview
- **Google Gemini — `gemini-2.5-flash`** (All 6 tasks)
  - *Source:* Google Gemini Model Capabilities (high-throughput balanced multimodal reasoning) — https://ai.google.dev/gemini-api/docs/models
- **Mistral — `codestral-latest`** (`code_generation`, `chat` only)
  - *Source:* Mistral Codestral Overview — https://docs.mistral.ai/capabilities/code_generation/ *(scoped away from non-coding RAG/agentic orchestration)*
- **Together AI — `Qwen/Qwen2.5-72B-Instruct-Turbo`** (All 6 tasks)
  - *Source:* Together Serverless Models & Qwen 2.5 open-weight benchmarks — https://docs.together.ai/docs/serverless-models
- **Groq — `openai/gpt-oss-120b`** (`balanced`, pricing currently `unknown` so excluded from dollar recommendations) — https://console.groq.com/docs/models

### Small / Budget Tier (`economy`)
- **Anthropic — `claude-haiku-4-5`** (All 6 tasks; fastest low-cost Claude tier)
  - *Source:* Anthropic Models Overview — https://docs.anthropic.com/en/docs/about-claude/models/overview
- **Mistral — `mistral-small-latest`** (`chat`, `classification_extraction`, `summarization`, `code_generation`, `rag_qa`; excluded from `agentic_multistep`)
  - *Source:* Mistral Models Overview — https://docs.mistral.ai/getting-started/models/models_overview/
- **DeepSeek — `deepseek-flash`** (All 6 tasks; high-throughput V4 tier)
  - *Source:* DeepSeek Platform — https://www.deepseek.com/en/platform/

---

## 3. Where Engineering Judgment Was Required

1. **Restricting small models on `agentic_multistep`:** Smaller/economy checkpoints (`mistral-small-latest`, legacy 8B endpoints) show higher tool-call schema failure rates on multi-step loops, so we excluded them from `agentic_multistep` recommendations and kept them eligible for single-turn classification, extraction, summarization, and chat.
2. **Scoped `codestral-latest`:** Placed exclusively in `code_generation` and `chat` rather than general `rag_qa` or `classification_extraction` because it is specialized for code completion/FIM/instruct.
3. **Evaluation caveats stay visible:** Tier equivalence is task-dependent; every alternative card displays a mandatory warning (`"Cheaper option requiring benchmark/prompt evaluation — quality equivalence is not guaranteed without testing"`) rather than claiming drop-in parity.
4. **Excluding ambiguous/deprecated models from recommendations:** `gpt-4o`, `gpt-4o-mini`, `gpt-4.1`, `claude-opus-4`, and `gemini-2.5-flash-lite` are never proposed as migration targets because of deprecation timelines or tier ambiguity in published documentation.
