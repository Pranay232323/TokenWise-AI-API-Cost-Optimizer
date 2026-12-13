import { z } from "zod";
import { PROVIDERS_BY_ID } from "@/config/providers";
import {
  EXTRACTION_MAX_INPUT_LENGTH,
  FIELD_CONFIDENCE_VALUES,
  FIELD_STATUS_VALUES,
  WORKLOAD_FIELD_KEYS,
  type ExtractedWorkloadItem,
  type ExtractionApiSuccessResponse,
  type ExtractionBudgetStatus,
  type FieldProvenanceEntry,
  type WorkloadFieldKey,
} from "@/types/extraction";
import {
  PROVIDER_VALUES,
  QUALITY_REQUIREMENT_VALUES,
  TASK_TYPE_VALUES,
} from "@/types/workload";

export const extractWorkloadsRequestSchema = z.object({
  description: z
    .string({
      required_error: "Please enter a workload description.",
      invalid_type_error: "Workload description must be text.",
    })
    .trim()
    .min(1, "Please describe at least one AI workload before extracting.")
    .max(
      EXTRACTION_MAX_INPUT_LENGTH,
      `Description cannot exceed ${EXTRACTION_MAX_INPUT_LENGTH.toLocaleString()} characters.`
    ),
});

export const fieldProvenanceEntrySchema = z.object({
  status: z.enum(FIELD_STATUS_VALUES),
  confidence: z.enum(FIELD_CONFIDENCE_VALUES),
  reason: z.string().trim().max(240).optional(),
});

export const workloadFieldProvenanceSchema = z.object({
  name: fieldProvenanceEntrySchema,
  provider: fieldProvenanceEntrySchema,
  model: fieldProvenanceEntrySchema,
  monthlyRequests: fieldProvenanceEntrySchema,
  avgInputTokens: fieldProvenanceEntrySchema,
  avgOutputTokens: fieldProvenanceEntrySchema,
  taskType: fieldProvenanceEntrySchema,
  qualityRequirement: fieldProvenanceEntrySchema,
  repeatedInputPrefixPct: fieldProvenanceEntrySchema,
  batchableRequestsPct: fieldProvenanceEntrySchema,
});

export const rawExtractedWorkloadValuesSchema = z.object({
  name: z.string().trim().min(1).max(120).nullable(),
  provider: z.enum(PROVIDER_VALUES).nullable(),
  model: z.string().trim().min(1).max(120).nullable(),
  monthlyRequests: z
    .number()
    .int("Monthly requests must be a whole number.")
    .positive("Monthly requests must be greater than 0.")
    .nullable(),
  avgInputTokens: z
    .number()
    .int("Average input tokens must be a whole number.")
    .min(0, "Average input tokens cannot be negative.")
    .nullable(),
  avgOutputTokens: z
    .number()
    .int("Average output tokens must be a whole number.")
    .min(0, "Average output tokens cannot be negative.")
    .nullable(),
  taskType: z.enum(TASK_TYPE_VALUES).nullable(),
  qualityRequirement: z.enum(QUALITY_REQUIREMENT_VALUES).nullable(),
  repeatedInputPrefixPct: z
    .number()
    .min(0, "Repeated input prefix percentage must be between 0 and 100.")
    .max(100, "Repeated input prefix percentage must be between 0 and 100.")
    .nullable(),
  batchableRequestsPct: z
    .number()
    .min(0, "Batchable percentage must be between 0 and 100.")
    .max(100, "Batchable percentage must be between 0 and 100.")
    .nullable(),
});

export const rawGeminiWorkloadRecordSchema = z
  .object({
    values: rawExtractedWorkloadValuesSchema,
    fieldProvenance: workloadFieldProvenanceSchema,
    clarificationMessages: z.array(z.string().trim().min(1).max(300)).default([]),
  })
  .superRefine((record, ctx) => {
    const { values, fieldProvenance } = record;

    // Enforce catalog integrity for provider + model
    if (values.model !== null && values.provider === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["values", "model"],
        message: "A model cannot be assigned without a valid provider.",
      });
    }

    if (values.provider !== null && values.model !== null) {
      const catalog = PROVIDERS_BY_ID[values.provider];
      const allowedModels = catalog?.models.map((m) => m.id) ?? [];
      if (!allowedModels.includes(values.model)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["values", "model"],
          message: `Model "${values.model}" is not valid for provider "${values.provider}".`,
        });
      }
    }

    // Enforce provenance consistency (never silently mark null as provided, or missing as non-null)
    for (const field of WORKLOAD_FIELD_KEYS) {
      const value = values[field];
      const provenance = fieldProvenance[field];

      if (value === null && provenance.status === "provided") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["fieldProvenance", field, "status"],
          message: `Field "${field}" is null and cannot have status "provided".`,
        });
      }

      if (value === null && provenance.status === "inferred") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["fieldProvenance", field, "status"],
          message: `Field "${field}" is null and cannot have status "inferred".`,
        });
      }

      if (value !== null && provenance.status === "missing") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["fieldProvenance", field, "status"],
          message: `Field "${field}" has a value and cannot be marked "missing".`,
        });
      }
    }

    if (
      fieldProvenance.qualityRequirement.status === "inferred" &&
      !fieldProvenance.qualityRequirement.reason?.trim()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["fieldProvenance", "qualityRequirement", "reason"],
        message:
          'Inferred "qualityRequirement" must include a reason citing supporting user text.',
      });
    }
  });

export const geminiExtractionOutputSchema = z.object({
  workloads: z.array(rawGeminiWorkloadRecordSchema).max(20),
  clarificationMessages: z.array(z.string().trim().min(1).max(300)).default([]),
});

export type GeminiExtractionOutput = z.infer<typeof geminiExtractionOutputSchema>;

export function buildExtractionApiResponse(
  validated: GeminiExtractionOutput,
  meta: {
    modelUsed: string;
    budgetStatus: ExtractionBudgetStatus;
    idGenerator: () => string;
  }
): ExtractionApiSuccessResponse {
  const workloads: ExtractedWorkloadItem[] = [];
  const topLevelProvenance: Record<
    string,
    Record<WorkloadFieldKey, FieldProvenanceEntry>
  > = {};
  const topLevelInferred: ExtractionApiSuccessResponse["inferredFields"] = [];
  const topLevelMissing: ExtractionApiSuccessResponse["missingFields"] = [];
  const topLevelClarifications = new Set<string>(
    validated.clarificationMessages
  );

  for (const raw of validated.workloads) {
    const id = meta.idGenerator();
    const displayName = raw.values.name ?? "Unnamed Workload";

    const inferredFields: ExtractedWorkloadItem["inferredFields"] = [];
    const missingFields: WorkloadFieldKey[] = [];
    const needsConfirmationFields: WorkloadFieldKey[] = [];

    for (const field of WORKLOAD_FIELD_KEYS) {
      const prov = raw.fieldProvenance[field];
      if (prov.status === "inferred") {
        const reason =
          prov.reason?.trim() || "Inferred from workload description context.";
        inferredFields.push({
          field,
          reason,
          confidence: prov.confidence,
        });
        topLevelInferred.push({
          workloadId: id,
          workloadName: displayName,
          field,
          reason,
          confidence: prov.confidence,
        });
      } else if (prov.status === "missing") {
        missingFields.push(field);
        topLevelMissing.push({
          workloadId: id,
          workloadName: displayName,
          field,
        });
      } else if (prov.status === "needs_confirmation") {
        needsConfirmationFields.push(field);
      }
    }

    for (const msg of raw.clarificationMessages) {
      topLevelClarifications.add(msg);
    }

    topLevelProvenance[id] = raw.fieldProvenance;

    workloads.push({
      id,
      values: raw.values,
      fieldProvenance: raw.fieldProvenance,
      inferredFields,
      missingFields,
      needsConfirmationFields,
      clarificationMessages: raw.clarificationMessages,
    });
  }

  return {
    workloads,
    fieldProvenance: topLevelProvenance,
    inferredFields: topLevelInferred,
    missingFields: topLevelMissing,
    clarificationMessages: Array.from(topLevelClarifications),
    meta: {
      modelUsed: meta.modelUsed,
      extractedAt: new Date().toISOString(),
      budgetStatus: meta.budgetStatus,
    },
  };
}
