# TokenWise — Verified Pricing Sources

**Catalog Version:** `2026-12-14.2`  
**Currency / Unit:** USD per 1,000,000 tokens  
**Verification Date:** `2026-12-14`

> Every deterministic dollar figure in [pricing-catalog.ts](src/config/pricing-catalog.ts) traces directly to an official provider pricing page below. Models without an unambiguous public self-serve rate are explicitly marked `unknown` or `unavailable` (never `$0`).

## OpenAI
- `gpt-4o`: input $2.50 / output $10.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-14 *(Deprecated; scheduled shutdown Jan 14, 2027 — excluded from active recommendations)*
  - Prompt caching: read $1.25 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-14
  - Batch API (24h SLA): input $1.25 / output $5.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-14
- `gpt-4o-mini`: input $0.15 / output $0.60 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-14 *(Deprecated; scheduled shutdown Jan 14, 2027 — excluded from active recommendations)*
  - Prompt caching: read $0.075 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-14
  - Batch API (24h SLA): input $0.075 / output $0.30 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-14
- `o3-mini`: pricing `unavailable` (shut down Oct 23, 2026) — https://developers.openai.com/api/docs/pricing — checked 2026-12-14
- `gpt-4.1`: pricing `unknown` (conflicting tier figures observed in docs + scheduled Jan 14, 2027 shutdown) — https://developers.openai.com/api/docs/pricing — checked 2026-12-14
- `gpt-4.1-mini`: pricing `unknown` (conflicting tier figures observed in docs + scheduled Jan 14, 2027 shutdown) — https://developers.openai.com/api/docs/pricing — checked 2026-12-14

## Anthropic
- `claude-sonnet-4`: input $3.00 / output $15.00 per 1M tokens (<=200K context tier) — https://docs.anthropic.com/en/docs/about-claude/pricing — checked 2026-12-14
  - Prompt caching: write (5m TTL $3.75 / 1h TTL $6.00 excluded from simple read estimates) / read $0.30 per 1M tokens — https://docs.anthropic.com/en/docs/about-claude/pricing — checked 2026-12-14
  - Message Batches: input $1.50 / output $7.50 per 1M tokens — https://docs.anthropic.com/en/docs/about-claude/pricing — checked 2026-12-14
- `claude-haiku-4-5`: input $1.00 / output $5.00 per 1M tokens — https://docs.anthropic.com/en/docs/about-claude/pricing — checked 2026-12-14
  - Prompt caching: write (5m TTL $1.25 / 1h TTL $2.00 excluded) / read $0.10 per 1M tokens — https://docs.anthropic.com/en/docs/about-claude/pricing — checked 2026-12-14
  - Message Batches: input $0.50 / output $2.50 per 1M tokens — https://docs.anthropic.com/en/docs/about-claude/pricing — checked 2026-12-14
- `claude-opus-4`: pricing `unknown` (varies across Opus 4.x revisions) — https://docs.anthropic.com/en/docs/about-claude/pricing — checked 2026-12-14
- `claude-haiku-3.5`: pricing `unavailable` (retired on first-party API) — https://docs.anthropic.com/en/docs/about-claude/pricing — checked 2026-12-14

## Google Gemini
- `gemini-2.5-pro`: input $1.25 / output $10.00 per 1M tokens (<=200K prompts) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-14
  - Context caching: read $0.125 per 1M tokens (hourly storage fees excluded) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-14
  - Batch API: input $0.625 / output $5.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-14
- `gemini-2.5-flash`: input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-14
  - Context caching: read $0.03 per 1M tokens (hourly storage fees excluded) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-14
  - Batch API: input $0.15 / output $1.25 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-14
- `gemini-2.5-flash-lite`: input $0.10 / output $0.40 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-14 *(Deprecated for new deployments — excluded from active recommendations)*
  - Context caching: read $0.01 per 1M tokens (hourly storage fees excluded) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-14
  - Batch API: input $0.05 / output $0.20 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-14
- `gemini-2.0-flash-lite`: pricing `unavailable` (deprecated/shut down) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-14

## Mistral
- `mistral-large-latest`: input $0.70 / output $2.10 per 1M tokens (global base rate; US/EU regional +10% surcharge excluded) — https://docs.mistral.ai/inference/pricing — checked 2026-12-14
  - Prompt caching: read $0.07 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-14
  - Batch API: input $0.35 / output $1.05 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-14
- `mistral-small-latest`: input $0.15 / output $0.60 per 1M tokens (global base rate) — https://docs.mistral.ai/inference/pricing — checked 2026-12-14
  - Prompt caching: read $0.015 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-14
  - Batch API: input $0.075 / output $0.30 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-14
- `codestral-latest`: input $0.30 / output $0.90 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-14
  - Batch API: input $0.15 / output $0.45 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-14

## DeepSeek
- `deepseek-v4-pro`: input $1.32 / output $3.96 per 1M tokens (conservative peak rates; off-peak 50% lower) — https://www.deepseek.com/en/platform/ — checked 2026-12-14
  - Context caching: read $0.044 per 1M tokens (peak rate) — https://www.deepseek.com/en/platform/ — checked 2026-12-14
  - Batch API: unavailable (time-of-day off-peak pricing replaces separate 24h Batch SLA)
- `deepseek-flash`: input $0.30 / output $1.20 per 1M tokens (conservative peak rates) — https://www.deepseek.com/en/platform/ — checked 2026-12-14
  - Context caching: read $0.006 per 1M tokens (peak rate) — https://www.deepseek.com/en/platform/ — checked 2026-12-14
- `deepseek-chat` / `deepseek-reasoner`: pricing `unavailable` (retired legacy V3/R1 aliases) — https://www.deepseek.com/en/platform/ — checked 2026-12-14

## Hosted Open-Weight (Groq & Together AI) & Self-Hosted
- `Qwen/Qwen2.5-72B-Instruct-Turbo` (Together AI): input $1.20 / output $1.20 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-14
- `meta-llama/Llama-3.3-70B-Instruct-Turbo` (Together AI): pricing `unknown` ($0.88–$1.04 tier ambiguity) — https://www.together.ai/pricing — checked 2026-12-14
- `mistralai/Mixtral-8x7B-Instruct-v0.1` (Together AI): pricing `unavailable` (serverless deprecated in favor of dedicated GPU) — https://www.together.ai/pricing — checked 2026-12-14
- `openai/gpt-oss-120b` & `openai/gpt-oss-20b` (Groq): pricing `unknown` (tier-dependent ranges in docs) — https://console.groq.com/docs/models — checked 2026-12-14
- `llama-3.3-70b-versatile` & `llama-3.1-8b-instant` (Groq): pricing `unavailable` (custom Enterprise agreement required) — https://console.groq.com/docs/models — checked 2026-12-14
- `self-hosted-custom` (Self-Hosted): pricing `not_applicable` (GPU compute & infra costs excluded; never assumed `$0`) — N/A — checked 2026-12-14
