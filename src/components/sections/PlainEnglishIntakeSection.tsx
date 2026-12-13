"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, Loader2, RefreshCw, Sparkles, Wand2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ExtractionReviewPanel } from "@/components/extraction/ExtractionReviewPanel";
import type { ReviewFieldErrors } from "@/components/extraction/ExtractionReviewCard";
import { generateWorkloadId } from "@/lib/utils";
import { workloadItemSchema } from "@/schemas/workload";
import {
  EXTRACTION_MAX_INPUT_LENGTH,
  WORKLOAD_FIELD_KEYS,
  type ExtractedWorkloadItem,
  type ExtractionApiErrorResponse,
  type ExtractionApiSuccessResponse,
  type ExtractionBudgetStatus,
  type WorkloadFieldKey,
} from "@/types/extraction";
import type { WorkloadInput } from "@/types/workload";

const EXAMPLE_DESCRIPTION =
  "We run a customer support chatbot using OpenAI models, handling approximately 40,000 chats per month. Our average prompt contains 2,000 input tokens and 500 output tokens. We also classify around 200,000 support tickets every month.";

interface PlainEnglishIntakeSectionProps {
  onConfirmWorkloads?: (workloads: WorkloadInput[]) => void;
}

function recomputeItemLists(
  item: ExtractedWorkloadItem
): ExtractedWorkloadItem {
  const inferredFields: ExtractedWorkloadItem["inferredFields"] = [];
  const missingFields: WorkloadFieldKey[] = [];
  const needsConfirmationFields: WorkloadFieldKey[] = [];

  for (const field of WORKLOAD_FIELD_KEYS) {
    const prov = item.fieldProvenance[field];
    if (prov.status === "inferred") {
      inferredFields.push({
        field,
        reason: prov.reason ?? "AI inferred value.",
        confidence: prov.confidence,
      });
    } else if (prov.status === "missing") {
      missingFields.push(field);
    } else if (prov.status === "needs_confirmation") {
      needsConfirmationFields.push(field);
    }
  }

  return {
    ...item,
    inferredFields,
    missingFields,
    needsConfirmationFields,
  };
}

export function PlainEnglishIntakeSection({
  onConfirmWorkloads,
}: PlainEnglishIntakeSectionProps) {
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [extractedWorkloads, setExtractedWorkloads] = useState<
    ExtractedWorkloadItem[] | null
  >(null);
  const [clarifications, setClarifications] = useState<string[]>([]);
  const [budgetStatus, setBudgetStatus] = useState<
    ExtractionBudgetStatus | undefined
  >(undefined);
  const [reviewErrors, setReviewErrors] = useState<
    Record<string, ReviewFieldErrors>
  >({});
  const [validationErrorBanner, setValidationErrorBanner] = useState<
    string | null
  >(null);
  const [confirmedNotice, setConfirmedNotice] = useState<string | null>(null);

  const charCount = description.length;
  const isOverLimit = charCount > EXTRACTION_MAX_INPUT_LENGTH;

  const runExtraction = async () => {
    const trimmed = description.trim();
    if (!trimmed) {
      setErrorMessage(
        "Please enter a plain-English description of your AI workload first."
      );
      return;
    }

    if (trimmed.length > EXTRACTION_MAX_INPUT_LENGTH) {
      setErrorMessage(
        `Description exceeds the ${EXTRACTION_MAX_INPUT_LENGTH.toLocaleString()}-character limit. Please shorten it before extracting.`
      );
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setConfirmedNotice(null);
    setReviewErrors({});
    setValidationErrorBanner(null);

    try {
      const response = await fetch("/api/extract-workloads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ description: trimmed }),
      });

      const payload = (await response.json()) as
        | ExtractionApiSuccessResponse
        | ExtractionApiErrorResponse;

      if (!response.ok || "error" in payload) {
        const message =
          "error" in payload
            ? payload.error.message
            : "Unable to extract workloads right now. Please retry or use the manual workload form.";
        setErrorMessage(message);
        return;
      }

      setExtractedWorkloads(payload.workloads);
      setClarifications(payload.clarificationMessages);
      setBudgetStatus(payload.meta.budgetStatus);
    } catch {
      setErrorMessage(
        "Could not connect to the AI extraction endpoint. Your description has been preserved—you can retry or enter workloads in the manual form above."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleInsertExample = () => {
    setDescription(EXAMPLE_DESCRIPTION);
    setErrorMessage(null);
    setConfirmedNotice(null);
  };

  const handleUpdateField = <K extends WorkloadFieldKey>(
    workloadId: string,
    field: K,
    value: ExtractedWorkloadItem["values"][K]
  ) => {
    setExtractedWorkloads((prev) => {
      if (!prev) return prev;
      return prev.map((item) => {
        if (item.id !== workloadId) return item;

        const nextValues = {
          ...item.values,
          [field]: value,
        };
        const nextProvenance = {
          ...item.fieldProvenance,
          [field]: {
            status: value === null ? ("missing" as const) : ("provided" as const),
            confidence: value === null ? ("low" as const) : ("high" as const),
          },
        };

        if (field === "provider" && value !== item.values.provider) {
          nextValues.model = null;
          nextProvenance.model = {
            status: value ? "needs_confirmation" : "missing",
            confidence: "low",
            reason: value
              ? "Please select a model for the chosen provider."
              : undefined,
          };
        }

        return recomputeItemLists({
          ...item,
          values: nextValues,
          fieldProvenance: nextProvenance,
        });
      });
    });

    setReviewErrors((prev) => {
      const existing = prev[workloadId];
      if (!existing) return prev;
      const updated = { ...existing };
      delete updated[field];
      if (field === "provider") {
        delete updated.model;
      }
      return {
        ...prev,
        [workloadId]: updated,
      };
    });
    setValidationErrorBanner(null);
  };

  const handleRemoveExtracted = (workloadId: string) => {
    setExtractedWorkloads((prev) =>
      prev ? prev.filter((item) => item.id !== workloadId) : prev
    );
    setReviewErrors((prev) => {
      const next = { ...prev };
      delete next[workloadId];
      return next;
    });
    setValidationErrorBanner(null);
  };

  const handleConfirmWorkloads = () => {
    if (!extractedWorkloads || extractedWorkloads.length === 0) return;

    const nextErrors: Record<string, ReviewFieldErrors> = {};
    const validWorkloads: WorkloadInput[] = [];

    for (const item of extractedWorkloads) {
      const fieldErrs: ReviewFieldErrors = {};

      if (item.values.taskType === null) {
        fieldErrs.taskType = "Please select a task type.";
      }

      if (item.values.qualityRequirement === null) {
        fieldErrs.qualityRequirement =
          "Please select a quality requirement before confirming.";
      }

      const candidate: WorkloadInput = {
        id: item.id || generateWorkloadId(),
        name: item.values.name ?? "",
        provider: item.values.provider ?? "",
        model: item.values.model ?? "",
        monthlyRequests: item.values.monthlyRequests ?? "",
        avgInputTokens: item.values.avgInputTokens ?? "",
        avgOutputTokens: item.values.avgOutputTokens ?? "",
        taskType: item.values.taskType ?? "chat",
        qualityRequirement: item.values.qualityRequirement ?? "good_enough",
        repeatedInputPrefixPct: item.values.repeatedInputPrefixPct ?? "",
        batchableRequestsPct: item.values.batchableRequestsPct ?? "",
      };

      const parsed = workloadItemSchema.safeParse(candidate);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          const key = issue.path[0] as WorkloadFieldKey | undefined;
          if (key && !fieldErrs[key]) {
            fieldErrs[key] = issue.message;
          }
        }
      }

      if (Object.keys(fieldErrs).length > 0 || !parsed.success) {
        nextErrors[item.id] = fieldErrs;
      } else {
        validWorkloads.push({
          ...parsed.data,
          id: generateWorkloadId(),
        });
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setReviewErrors(nextErrors);
      setValidationErrorBanner(
        "Please complete the highlighted missing or unconfirmed fields before adding these workloads to your optimizer."
      );
      return;
    }

    onConfirmWorkloads?.(validWorkloads);
    setConfirmedNotice(
      `Added ${validWorkloads.length} reviewed workload${
        validWorkloads.length === 1 ? "" : "s"
      } to the Workload Optimizer above and saved locally.`
    );
    setExtractedWorkloads(null);
    setClarifications([]);
    setReviewErrors({});
    setValidationErrorBanner(null);
  };

  const handleDiscardReview = () => {
    setExtractedWorkloads(null);
    setClarifications([]);
    setReviewErrors({});
    setValidationErrorBanner(null);
  };

  return (
    <section
      id="plain-english-intake"
      aria-labelledby="plain-english-heading"
      className="pb-16 pt-4"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Card className="border-slate-200 bg-white">
          <CardHeader className="border-b border-slate-100 pb-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-teal-200/70 bg-teal-50 text-teal-700">
                  <Wand2 className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <CardTitle id="plain-english-heading" className="text-lg">
                    Describe your AI workload in plain English.
                  </CardTitle>
                  <CardDescription className="mt-0.5">
                    Convert natural-language notes into structured, reviewed
                    workloads using Gemini AI.
                  </CardDescription>
                </div>
              </div>
              <Badge variant="default">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>AI Extraction Enabled</span>
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-5 pt-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="plain-english-textarea">
                  Workload Description
                </Label>
                <div className="flex items-center gap-4">
                  <span
                    className={`font-mono text-xs ${
                      isOverLimit ? "font-semibold text-red-600" : "text-slate-500"
                    }`}
                  >
                    {charCount.toLocaleString()} /{" "}
                    {EXTRACTION_MAX_INPUT_LENGTH.toLocaleString()} chars
                  </span>
                  <button
                    type="button"
                    onClick={handleInsertExample}
                    className="text-xs font-medium text-teal-700 hover:text-teal-800 hover:underline"
                  >
                    Insert example text
                  </button>
                </div>
              </div>
              <Textarea
                id="plain-english-textarea"
                rows={5}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                  if (confirmedNotice) setConfirmedNotice(null);
                }}
                placeholder={EXAMPLE_DESCRIPTION}
                hasError={isOverLimit}
                className="resize-y"
              />
              <p className="text-xs text-slate-500">
                Example: &ldquo;{EXAMPLE_DESCRIPTION}&rdquo;
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Button
                type="button"
                onClick={runExtraction}
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    Extracting Workloads...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Extract Workloads with AI
                  </>
                )}
              </Button>
              <span className="text-xs text-slate-500">
                Extracted numbers are never invented; inferred &amp; missing
                fields are highlighted for review.
              </span>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50/80 p-4 text-sm text-red-900 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="text-xs font-semibold sm:text-sm">
                      Extraction could not be completed
                    </p>
                    <p className="text-xs leading-relaxed text-red-800">
                      {errorMessage}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={runExtraction}
                    disabled={isLoading}
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Retry
                  </Button>
                  <Button asChild variant="ghost" size="sm">
                    <Link href="#optimizer">Manual Form</Link>
                  </Button>
                </div>
              </div>
            )}

            {confirmedNotice && (
              <div
                role="status"
                className="flex items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50/80 p-4 text-xs text-teal-950 sm:text-sm"
              >
                <span>{confirmedNotice}</span>
                <Link
                  href="#optimizer"
                  className="shrink-0 font-semibold text-teal-800 underline underline-offset-2"
                >
                  View in Optimizer
                </Link>
              </div>
            )}

            {extractedWorkloads !== null && (
              <ExtractionReviewPanel
                workloads={extractedWorkloads}
                clarificationMessages={clarifications}
                budgetStatus={budgetStatus}
                reviewErrors={reviewErrors}
                validationErrorBanner={validationErrorBanner}
                onUpdateField={handleUpdateField}
                onRemoveWorkload={handleRemoveExtracted}
                onConfirmWorkloads={handleConfirmWorkloads}
                onDiscardReview={handleDiscardReview}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
