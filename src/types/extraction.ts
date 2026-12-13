import type {
  ProviderId,
  QualityRequirement,
  TaskType,
} from "@/types/workload";

export const EXTRACTION_MAX_INPUT_LENGTH = 5000;

export const WORKLOAD_FIELD_KEYS = [
  "name",
  "provider",
  "model",
  "monthlyRequests",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedInputPrefixPct",
  "batchableRequestsPct",
] as const;

export type WorkloadFieldKey = (typeof WORKLOAD_FIELD_KEYS)[number];

export const FIELD_STATUS_VALUES = [
  "provided",
  "inferred",
  "needs_confirmation",
  "missing",
] as const;

export type FieldProvenanceStatus = (typeof FIELD_STATUS_VALUES)[number];

export const FIELD_CONFIDENCE_VALUES = ["high", "medium", "low"] as const;

export type FieldConfidence = (typeof FIELD_CONFIDENCE_VALUES)[number];

export interface FieldProvenanceEntry {
  status: FieldProvenanceStatus;
  confidence: FieldConfidence;
  reason?: string;
}

export interface ExtractedWorkloadValues {
  name: string | null;
  provider: ProviderId | null;
  model: string | null;
  monthlyRequests: number | null;
  avgInputTokens: number | null;
  avgOutputTokens: number | null;
  taskType: TaskType | null;
  qualityRequirement: QualityRequirement | null;
  repeatedInputPrefixPct: number | null;
  batchableRequestsPct: number | null;
}

export interface ExtractedWorkloadItem {
  id: string;
  values: ExtractedWorkloadValues;
  fieldProvenance: Record<WorkloadFieldKey, FieldProvenanceEntry>;
  inferredFields: {
    field: WorkloadFieldKey;
    reason: string;
    confidence: FieldConfidence;
  }[];
  missingFields: WorkloadFieldKey[];
  needsConfirmationFields: WorkloadFieldKey[];
  clarificationMessages: string[];
}

export interface ExtractionBudgetStatus {
  remainingRequestsToday: number;
  dailyRequestLimit: number;
  remainingBudgetUsd: number;
  dailyBudgetCapUsd: number;
}

export interface ExtractionApiSuccessResponse {
  workloads: ExtractedWorkloadItem[];
  fieldProvenance: Record<string, Record<WorkloadFieldKey, FieldProvenanceEntry>>;
  inferredFields: {
    workloadId: string;
    workloadName: string;
    field: WorkloadFieldKey;
    reason: string;
    confidence: FieldConfidence;
  }[];
  missingFields: {
    workloadId: string;
    workloadName: string;
    field: WorkloadFieldKey;
  }[];
  clarificationMessages: string[];
  meta: {
    modelUsed: string;
    extractedAt: string;
    budgetStatus: ExtractionBudgetStatus;
  };
}

export interface ExtractionApiErrorResponse {
  error: {
    code:
      | "INVALID_REQUEST"
      | "INPUT_TOO_LONG"
      | "RATE_LIMITED"
      | "BUDGET_EXCEEDED"
      | "GEMINI_NOT_CONFIGURED"
      | "EXTRACTION_VALIDATION_FAILED"
      | "GEMINI_UNAVAILABLE";
    message: string;
    retryAfterSeconds?: number;
  };
}
