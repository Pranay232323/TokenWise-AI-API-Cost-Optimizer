import { generateWorkloadId } from "@/lib/utils";
import {
  buildExtractionApiResponse,
  geminiExtractionOutputSchema,
  type GeminiExtractionOutput,
} from "@/schemas/extraction";
import type {
  ExtractionApiSuccessResponse,
  ExtractionBudgetStatus,
} from "@/types/extraction";

export class ExtractionValidationError extends Error {
  public readonly issues: string[];

  constructor(message: string, issues: string[] = []) {
    super(message);
    this.name = "ExtractionValidationError";
    this.issues = issues;
  }
}

const QUALITY_PREFERENCE_SIGNAL_REGEX =
  /\b(frontier|flagship|highest\s+(?:quality|accuracy|capability)|maximum\s+(?:quality|accuracy)|top[\s-]tier|best\s+possible|state[\s-]of[\s-]the[\s-]art|sota|mission[\s-]critical|zero\s+tolerance|good\s+enough|acceptable\s+quality|balanced\s+quality|moderate\s+quality|decent\s+quality|doesn'?t\s+need\s+(?:the\s+)?best|cheapest|lowest\s+cost|minimum\s+cost|ultra[\s-]cheap|budget[\s-]first|cost[\s-]sensitive|as\s+cheap\s+as\s+possible|prioritize\s+cost|accuracy\s+is\s+critical|quality\s+requirement)\b/i;

const GENERIC_TASK_DEFAULT_REASON_REGEX =
  /\b(default|defaults\s+to|typically|usually|standard\s+.*(chatbot|classification|summarization|task))\b/i;

/**
 * Prevents the LLM from inventing a qualityRequirement when the user's
 * description contains no explicit quality/accuracy/cost preference, or when
 * the model's reason reveals a generic task-type assumption.
 */
function enforceStrictQualityPreference(
  output: GeminiExtractionOutput,
  sourceDescription?: string
): GeminiExtractionOutput {
  const hasExplicitSignalInText = sourceDescription
    ? QUALITY_PREFERENCE_SIGNAL_REGEX.test(sourceDescription)
    : true;

  const updatedWorkloads = output.workloads.map((record) => {
    const currentValue = record.values.qualityRequirement;
    const prov = record.fieldProvenance.qualityRequirement;

    if (currentValue === null) {
      return record;
    }

    const reasonSuggestsGenericDefault =
      prov.status === "inferred" &&
      GENERIC_TASK_DEFAULT_REASON_REGEX.test(prov.reason ?? "");

    const shouldResetToMissing =
      !hasExplicitSignalInText || reasonSuggestsGenericDefault;

    if (!shouldResetToMissing) {
      return record;
    }

    const workloadLabel = record.values.name ?? "this workload";
    const clarification = `Please select your quality requirement for ${workloadLabel} (no quality preference was specified).`;
    const nextClarifications = record.clarificationMessages.includes(
      clarification
    )
      ? record.clarificationMessages
      : [...record.clarificationMessages, clarification];

    return {
      ...record,
      values: {
        ...record.values,
        qualityRequirement: null,
      },
      fieldProvenance: {
        ...record.fieldProvenance,
        qualityRequirement: {
          status: "missing" as const,
          confidence: "low" as const,
          reason:
            "No explicit quality or cost-tier preference was stated in the description.",
        },
      },
      clarificationMessages: nextClarifications,
    };
  });

  return {
    ...output,
    workloads: updatedWorkloads,
  };
}

export function parseAndValidateGeminiPayload(
  rawText: string,
  meta: {
    modelUsed: string;
    budgetStatus: ExtractionBudgetStatus;
    idGenerator?: () => string;
    sourceDescription?: string;
  }
): ExtractionApiSuccessResponse {
  if (!rawText || !rawText.trim()) {
    throw new ExtractionValidationError(
      "AI model returned an empty response."
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    throw new ExtractionValidationError(
      "AI model returned invalid JSON that could not be parsed."
    );
  }

  const validated = geminiExtractionOutputSchema.safeParse(parsedJson);
  if (!validated.success) {
    const issues = validated.error.issues.map(
      (issue) => `${issue.path.join(".") || "root"}: ${issue.message}`
    );
    throw new ExtractionValidationError(
      "AI extraction response failed strict schema validation.",
      issues
    );
  }

  const guarded = enforceStrictQualityPreference(
    validated.data,
    meta.sourceDescription
  );

  return buildExtractionApiResponse(guarded, {
    modelUsed: meta.modelUsed,
    budgetStatus: meta.budgetStatus,
    idGenerator: meta.idGenerator ?? generateWorkloadId,
  });
}
