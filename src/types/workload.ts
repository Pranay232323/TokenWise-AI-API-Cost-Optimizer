export const TASK_TYPE_VALUES = [
  "chat",
  "classification_extraction",
  "summarization",
  "code_generation",
  "rag_qa",
  "agentic_multistep",
] as const;

export type TaskType = (typeof TASK_TYPE_VALUES)[number];

export const QUALITY_REQUIREMENT_VALUES = [
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
] as const;

export type QualityRequirement = (typeof QUALITY_REQUIREMENT_VALUES)[number];

export const PROVIDER_VALUES = [
  "openai",
  "anthropic",
  "google_gemini",
  "mistral",
  "deepseek",
  "groq",
  "together_ai",
  "self_hosted",
  "hosted_open_weight",
] as const;

export type ProviderId = (typeof PROVIDER_VALUES)[number];

export interface ModelCatalogEntry {
  id: string;
  label: string;
  category: string;
  isPlaceholderCatalogEntry?: boolean;
}

export interface ProviderCatalogEntry {
  id: ProviderId;
  label: string;
  shortDescription: string;
  pricingStatusNote: string;
  models: ModelCatalogEntry[];
}

export interface WorkloadInput {
  id: string;
  name: string;
  provider: ProviderId | "";
  model: string;
  monthlyRequests: number | "";
  avgInputTokens: number | "";
  avgOutputTokens: number | "";
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedInputPrefixPct: number | "";
  batchableRequestsPct: number | "";
}

export interface ValidatedWorkload {
  id: string;
  name: string;
  provider: ProviderId;
  model: string;
  monthlyRequests: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedInputPrefixPct: number;
  batchableRequestsPct: number;
}

export type WorkloadDataOrigin = "user" | "example";

export interface StoredWorkloadState {
  version: 1;
  origin: WorkloadDataOrigin;
  updatedAt: string;
  workloads: WorkloadInput[];
}
