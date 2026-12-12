import { z } from "zod";
import { PROVIDERS_BY_ID } from "@/config/providers";
import {
  PROVIDER_VALUES,
  QUALITY_REQUIREMENT_VALUES,
  TASK_TYPE_VALUES,
  type ProviderId,
} from "@/types/workload";

function parseRequiredNumber(fieldLabel: string) {
  return z.preprocess(
    (value) => {
      if (value === "" || value === null || value === undefined) {
        return undefined;
      }
      if (typeof value === "number") {
        return Number.isNaN(value) ? "__INVALID__" : value;
      }
      if (typeof value === "string") {
        const trimmed = value.trim();
        if (trimmed === "") return undefined;
        const parsed = Number(trimmed);
        return Number.isNaN(parsed) ? "__INVALID__" : parsed;
      }
      return "__INVALID__";
    },
    z.number({
      required_error: `${fieldLabel} is required.`,
      invalid_type_error: `${fieldLabel} must be a valid number.`,
    }).finite(`${fieldLabel} must be a finite number.`)
  );
}

export const workloadItemSchema = z
  .object({
    id: z.string().min(1, "Workload ID is required."),
    name: z
      .string()
      .trim()
      .min(1, "Workload name is required.")
      .max(120, "Workload name must be 120 characters or fewer."),
    provider: z
      .string()
      .refine(
        (val): val is ProviderId =>
          (PROVIDER_VALUES as readonly string[]).includes(val),
        { message: "Please select an AI provider." }
      ),
    model: z.string().trim().min(1, "Please select an AI model."),
    monthlyRequests: parseRequiredNumber("Monthly requests").pipe(
      z
        .number()
        .int("Monthly requests must be a whole number.")
        .positive("Monthly requests must be greater than 0.")
    ),
    avgInputTokens: parseRequiredNumber("Average input tokens").pipe(
      z
        .number()
        .int("Average input tokens must be a whole number.")
        .min(0, "Average input tokens cannot be negative.")
    ),
    avgOutputTokens: parseRequiredNumber("Average output tokens").pipe(
      z
        .number()
        .int("Average output tokens must be a whole number.")
        .min(0, "Average output tokens cannot be negative.")
    ),
    taskType: z.enum(TASK_TYPE_VALUES, {
      errorMap: () => ({ message: "Please select a valid task type." }),
    }),
    qualityRequirement: z.enum(QUALITY_REQUIREMENT_VALUES, {
      errorMap: () => ({ message: "Please select a valid quality requirement." }),
    }),
    repeatedInputPrefixPct: parseRequiredNumber(
      "Repeated input prefix percentage"
    ).pipe(
      z
        .number()
        .min(0, "Percentage must be between 0 and 100.")
        .max(100, "Percentage must be between 0 and 100.")
    ),
    batchableRequestsPct: parseRequiredNumber(
      "Requests that can wait up to 24 hours"
    ).pipe(
      z
        .number()
        .min(0, "Percentage must be between 0 and 100.")
        .max(100, "Percentage must be between 0 and 100.")
    ),
  })
  .superRefine((data, ctx) => {
    const providerCatalog = PROVIDERS_BY_ID[data.provider];
    if (!providerCatalog) return;

    const validModelIds = providerCatalog.models.map((m) => m.id);
    if (!validModelIds.includes(data.model)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["model"],
        message: "Selected model does not belong to the chosen provider.",
      });
    }
  });

export const workloadCollectionSchema = z.object({
  workloads: z
    .array(workloadItemSchema)
    .min(1, "Add at least one AI workload to analyze."),
});

export type WorkloadFormValues = {
  workloads: {
    id: string;
    name: string;
    provider: ProviderId | "";
    model: string;
    monthlyRequests: number | "";
    avgInputTokens: number | "";
    avgOutputTokens: number | "";
    taskType: (typeof TASK_TYPE_VALUES)[number];
    qualityRequirement: (typeof QUALITY_REQUIREMENT_VALUES)[number];
    repeatedInputPrefixPct: number | "";
    batchableRequestsPct: number | "";
  }[];
};
