import type {
  ProviderCatalogEntry,
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadInput,
} from "@/types/workload";

/**
 * Centralized provider and model catalog configuration.
 *
 * Pricing records live separately in src/config/pricing-catalog.ts with
 * verification metadata, official source URLs, and explicit unknown/unavailable
 * statuses where official per-token API rates cannot be verified.
 */
export const PROVIDERS_CATALOG: readonly ProviderCatalogEntry[] = [
  {
    id: "openai",
    label: "OpenAI",
    shortDescription: "GPT flagship, mini, and reasoning model families.",
    pricingStatusNote: "Verified standard, cached input, and Batch API pricing available.",
    models: [
      { id: "gpt-4o", label: "GPT-4o (Flagship multimodal)", category: "General & Multimodal" },
      { id: "gpt-4o-mini", label: "GPT-4o mini (High-throughput)", category: "Cost-efficient" },
      { id: "o3-mini", label: "o3-mini (Reasoning)", category: "Reasoning" },
      { id: "gpt-4.1", label: "GPT-4.1 (Coding & instruction)", category: "General & Coding" },
      { id: "gpt-4.1-mini", label: "GPT-4.1 mini (Balanced)", category: "Balanced" },
    ],
  },
  {
    id: "anthropic",
    label: "Anthropic",
    shortDescription: "Claude Opus, Sonnet, and Haiku model tiers.",
    pricingStatusNote: "Verified standard, prompt caching (read), and Message Batches pricing.",
    models: [
      { id: "claude-sonnet-4", label: "Claude Sonnet 4 (Balanced)", category: "Balanced" },
      { id: "claude-opus-4", label: "Claude Opus 4 (Frontier)", category: "Frontier" },
      { id: "claude-haiku-4-5", label: "Claude Haiku 4.5 (Fast & Efficient)", category: "Fast & Efficient" },
      { id: "claude-haiku-3.5", label: "Claude Haiku 3.5 (Legacy / Retired)", category: "Legacy" },
    ],
  },
  {
    id: "google_gemini",
    label: "Google Gemini",
    shortDescription: "Gemini Pro and Flash models for context-heavy workloads.",
    pricingStatusNote: "Verified standard, context caching, and Batch API pricing.",
    models: [
      { id: "gemini-2.5-pro", label: "Gemini 2.5 Pro (Frontier reasoning)", category: "Frontier" },
      { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash (Balanced speed)", category: "Balanced" },
      { id: "gemini-2.5-flash-lite", label: "Gemini 2.5 Flash-Lite (High volume)", category: "High-volume" },
      { id: "gemini-2.0-flash-lite", label: "Gemini 2.0 Flash-Lite (Deprecated)", category: "Legacy" },
    ],
  },
  {
    id: "mistral",
    label: "Mistral",
    shortDescription: "Mistral Large, Small, and Codestral commercial endpoints.",
    pricingStatusNote: "Verified standard, prompt caching, and Batch API pricing.",
    models: [
      { id: "mistral-large-latest", label: "Mistral Large", category: "Flagship" },
      { id: "mistral-small-latest", label: "Mistral Small", category: "Fast & Efficient" },
      { id: "codestral-latest", label: "Codestral", category: "Code Generation" },
    ],
  },
  {
    id: "deepseek",
    label: "DeepSeek",
    shortDescription: "DeepSeek V4 Flash and Pro API endpoints (peak/off-peak).",
    pricingStatusNote: "Verified DeepSeek V4 peak pricing; legacy V3 IDs retired.",
    models: [
      { id: "deepseek-flash", label: "DeepSeek Flash (V4 series)", category: "General & Reasoning" },
      { id: "deepseek-v4-pro", label: "DeepSeek V4 Pro (Frontier)", category: "Frontier" },
      { id: "deepseek-chat", label: "DeepSeek Chat (Retired V3 alias)", category: "Legacy" },
      { id: "deepseek-reasoner", label: "DeepSeek Reasoner (Retired R1 alias)", category: "Legacy" },
    ],
  },
  {
    id: "groq",
    label: "Groq",
    shortDescription: "High-speed serverless & enterprise inference on Groq LPU.",
    pricingStatusNote: "Self-serve GPT-OSS pricing verified; Llama tiers enterprise-only.",
    models: [
      { id: "openai/gpt-oss-120b", label: "GPT-OSS 120B (Groq Self-Serve)", category: "Open-Weight 120B" },
      { id: "openai/gpt-oss-20b", label: "GPT-OSS 20B (Groq Self-Serve)", category: "Open-Weight 20B" },
      { id: "llama-3.3-70b-versatile", label: "Llama 3.3 70B Versatile (Enterprise)", category: "Enterprise" },
      { id: "llama-3.1-8b-instant", label: "Llama 3.1 8B Instant (Enterprise)", category: "Enterprise" },
    ],
  },
  {
    id: "together_ai",
    label: "Together AI",
    shortDescription: "Serverless open-weight inference hosted on Together AI.",
    pricingStatusNote: "Verified serverless rates for Llama 3.3 70B Turbo & Qwen 2.5 72B.",
    models: [
      { id: "meta-llama/Llama-3.3-70B-Instruct-Turbo", label: "Llama 3.3 70B Instruct Turbo", category: "Open-Weight 70B" },
      { id: "Qwen/Qwen2.5-72B-Instruct-Turbo", label: "Qwen 2.5 72B Instruct Turbo", category: "Open-Weight 72B" },
      { id: "mistralai/Mixtral-8x7B-Instruct-v0.1", label: "Mixtral 8x7B Instruct (Dedicated / Legacy)", category: "MoE Open-Weight" },
    ],
  },
  {
    id: "self_hosted",
    label: "Self-Hosted (Own Infrastructure)",
    shortDescription: "Models deployed on your own GPUs, VPC, or Kubernetes clusters.",
    pricingStatusNote: "API token pricing is N/A; infrastructure & GPU costs are excluded.",
    models: [
      { id: "self-hosted-custom", label: "Self-Hosted Open-Weight / Custom Deployment", category: "Self-Hosted" },
    ],
  },
  {
    id: "hosted_open_weight",
    label: "Hosted Open-Weight (Unspecified Host)",
    shortDescription: "Legacy generic open-weight group — pick Groq or Together AI for verified rates.",
    pricingStatusNote: "Select Groq or Together AI directly for host-specific verified pricing.",
    models: [
      { id: "llama-3.3-70b-instruct", label: "Llama 3.3 70B Instruct (Select host for pricing)", category: "Open-Weight 70B" },
      { id: "llama-3.1-8b-instruct", label: "Llama 3.1 8B Instruct (Select host for pricing)", category: "Open-Weight 8B" },
      { id: "qwen-2.5-72b-instruct", label: "Qwen 2.5 72B Instruct (Select host for pricing)", category: "Open-Weight 72B" },
      { id: "mixtral-8x7b-instruct", label: "Mixtral 8x7B Instruct (Select host for pricing)", category: "MoE Open-Weight" },
    ],
  },
] as const;

export const PROVIDERS_BY_ID: Record<ProviderId, ProviderCatalogEntry> =
  PROVIDERS_CATALOG.reduce(
    (acc, provider) => {
      acc[provider.id] = provider;
      return acc;
    },
    {} as Record<ProviderId, ProviderCatalogEntry>
  );

export const TASK_TYPE_OPTIONS: readonly {
  value: TaskType;
  label: string;
  description: string;
}[] = [
  {
    value: "chat",
    label: "Chat",
    description: "Interactive user support, assistants, and conversational UI.",
  },
  {
    value: "classification_extraction",
    label: "Classification / Extraction",
    description: "Routing, tagging, JSON extraction, and moderation.",
  },
  {
    value: "summarization",
    label: "Summarization",
    description: "Meeting notes, ticket digests, and document condensation.",
  },
  {
    value: "code_generation",
    label: "Code Generation",
    description: "Code synthesis, refactoring, SQL generation, and PR review.",
  },
  {
    value: "rag_qa",
    label: "RAG / Q&A",
    description: "Grounded answers over knowledge bases and retrieved chunks.",
  },
  {
    value: "agentic_multistep",
    label: "Agentic / Multi-step",
    description: "Tool use, planning loops, and multi-turn autonomous workflows.",
  },
] as const;

export const QUALITY_REQUIREMENT_OPTIONS: readonly {
  value: QualityRequirement;
  label: string;
  description: string;
}[] = [
  {
    value: "must_stay_frontier",
    label: "Must stay frontier",
    description: "Maximum reasoning accuracy; cost secondary to capability.",
  },
  {
    value: "good_enough",
    label: "Good enough is fine",
    description: "Balanced quality and cost; open to mid-tier alternatives.",
  },
  {
    value: "cheapest_that_works",
    label: "Cheapest that works",
    description: "Prioritize aggressive cost reduction for structured/simple tasks.",
  },
] as const;

export function getModelsForProvider(providerId: ProviderId | ""): readonly {
  id: string;
  label: string;
  category: string;
}[] {
  if (!providerId) return [];
  return PROVIDERS_BY_ID[providerId]?.models ?? [];
}

export function getProviderLabel(providerId: ProviderId | ""): string {
  if (!providerId) return "Unselected provider";
  return PROVIDERS_BY_ID[providerId]?.label ?? providerId;
}

export function getModelLabel(providerId: ProviderId | "", modelId: string): string {
  if (!providerId || !modelId) return modelId || "Unselected model";
  const match = PROVIDERS_BY_ID[providerId]?.models.find((m) => m.id === modelId);
  return match?.label ?? modelId;
}

export function createEmptyWorkload(id: string): WorkloadInput {
  return {
    id,
    name: "",
    provider: "",
    model: "",
    monthlyRequests: "",
    avgInputTokens: "",
    avgOutputTokens: "",
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedInputPrefixPct: 0,
    batchableRequestsPct: 0,
  };
}

export const EXAMPLE_WORKLOADS: readonly Omit<WorkloadInput, "id">[] = [
  {
    name: "Example: Customer Support Chatbot",
    provider: "openai",
    model: "gpt-4o",
    monthlyRequests: 40000,
    avgInputTokens: 1200,
    avgOutputTokens: 350,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedInputPrefixPct: 45,
    batchableRequestsPct: 0,
  },
  {
    name: "Example: Support Ticket Classification",
    provider: "anthropic",
    model: "claude-sonnet-4",
    monthlyRequests: 200000,
    avgInputTokens: 600,
    avgOutputTokens: 60,
    taskType: "classification_extraction",
    qualityRequirement: "cheapest_that_works",
    repeatedInputPrefixPct: 70,
    batchableRequestsPct: 80,
  },
];
