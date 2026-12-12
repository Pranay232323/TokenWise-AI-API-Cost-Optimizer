import { z } from "zod";
import { PROVIDERS_BY_ID } from "@/config/providers";
import {
  PROVIDER_VALUES,
  QUALITY_REQUIREMENT_VALUES,
  TASK_TYPE_VALUES,
  type ProviderId,
  type StoredWorkloadState,
  type WorkloadDataOrigin,
  type WorkloadInput,
} from "@/types/workload";

export const WORKLOAD_STORAGE_KEY = "tokenwise.workloads.v1";

const numberOrEmptySchema = z
  .union([z.literal(""), z.number().finite(), z.string()])
  .transform((val, ctx) => {
    if (val === "") return "" as const;
    if (typeof val === "number") return val;
    const trimmed = val.trim();
    if (trimmed === "") return "" as const;
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Invalid numeric value in storage",
      });
      return z.NEVER;
    }
    return parsed;
  });

const storedWorkloadItemSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  provider: z.union([
    z.literal(""),
    z.enum(PROVIDER_VALUES),
  ]),
  model: z.string(),
  monthlyRequests: numberOrEmptySchema,
  avgInputTokens: numberOrEmptySchema,
  avgOutputTokens: numberOrEmptySchema,
  taskType: z.enum(TASK_TYPE_VALUES),
  qualityRequirement: z.enum(QUALITY_REQUIREMENT_VALUES),
  repeatedInputPrefixPct: numberOrEmptySchema,
  batchableRequestsPct: numberOrEmptySchema,
});

const storedWorkloadStateSchema = z.object({
  version: z.literal(1),
  origin: z.enum(["user", "example"]),
  updatedAt: z.string(),
  workloads: z.array(storedWorkloadItemSchema).min(1),
});

export interface LoadStorageResult {
  state: StoredWorkloadState | null;
  hadCorruptedData: boolean;
}

function sanitizeStoredWorkload(item: z.infer<typeof storedWorkloadItemSchema>): WorkloadInput {
  const provider = item.provider as ProviderId | "";
  const validModels = provider ? PROVIDERS_BY_ID[provider]?.models.map((m) => m.id) ?? [] : [];
  const model = provider && validModels.includes(item.model) ? item.model : "";

  return {
    id: item.id,
    name: item.name,
    provider,
    model,
    monthlyRequests: item.monthlyRequests,
    avgInputTokens: item.avgInputTokens,
    avgOutputTokens: item.avgOutputTokens,
    taskType: item.taskType,
    qualityRequirement: item.qualityRequirement,
    repeatedInputPrefixPct: item.repeatedInputPrefixPct,
    batchableRequestsPct: item.batchableRequestsPct,
  };
}

export function parseStoredWorkloadState(raw: string | null): LoadStorageResult {
  if (!raw) {
    return { state: null, hadCorruptedData: false };
  }

  try {
    const parsedJson: unknown = JSON.parse(raw);
    const validated = storedWorkloadStateSchema.safeParse(parsedJson);

    if (!validated.success) {
      return { state: null, hadCorruptedData: true };
    }

    return {
      state: {
        version: 1,
        origin: validated.data.origin,
        updatedAt: validated.data.updatedAt,
        workloads: validated.data.workloads.map(sanitizeStoredWorkload),
      },
      hadCorruptedData: false,
    };
  } catch {
    return { state: null, hadCorruptedData: true };
  }
}

export function loadWorkloadsFromStorage(
  storage: Pick<Storage, "getItem" | "removeItem"> | undefined =
    typeof window !== "undefined" ? window.localStorage : undefined
): LoadStorageResult {
  if (!storage) {
    return { state: null, hadCorruptedData: false };
  }

  try {
    const raw = storage.getItem(WORKLOAD_STORAGE_KEY);
    const result = parseStoredWorkloadState(raw);
    if (result.hadCorruptedData) {
      storage.removeItem(WORKLOAD_STORAGE_KEY);
    }
    return result;
  } catch {
    return { state: null, hadCorruptedData: true };
  }
}

export function saveWorkloadsToStorage(
  workloads: WorkloadInput[],
  origin: WorkloadDataOrigin,
  storage: Pick<Storage, "setItem"> | undefined =
    typeof window !== "undefined" ? window.localStorage : undefined
): boolean {
  if (!storage) return false;

  const payload: StoredWorkloadState = {
    version: 1,
    origin,
    updatedAt: new Date().toISOString(),
    workloads,
  };

  try {
    storage.setItem(WORKLOAD_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearWorkloadsFromStorage(
  storage: Pick<Storage, "removeItem"> | undefined =
    typeof window !== "undefined" ? window.localStorage : undefined
): void {
  if (!storage) return;
  try {
    storage.removeItem(WORKLOAD_STORAGE_KEY);
  } catch {
    // Ignore storage access errors in restricted browser contexts.
  }
}
