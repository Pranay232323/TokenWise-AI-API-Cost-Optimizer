"use client";

import { AlertTriangle, CheckCircle2, HelpCircle, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  getModelsForProvider,
  PROVIDERS_CATALOG,
  QUALITY_REQUIREMENT_OPTIONS,
  TASK_TYPE_OPTIONS,
} from "@/config/providers";
import type {
  ExtractedWorkloadItem,
  FieldProvenanceEntry,
  FieldProvenanceStatus,
  WorkloadFieldKey,
} from "@/types/extraction";
import type { ProviderId, QualityRequirement, TaskType } from "@/types/workload";

export type ReviewFieldErrors = Partial<Record<WorkloadFieldKey, string>>;

interface ExtractionReviewCardProps {
  index: number;
  item: ExtractedWorkloadItem;
  errors?: ReviewFieldErrors;
  onUpdateField: <K extends WorkloadFieldKey>(
    workloadId: string,
    field: K,
    value: ExtractedWorkloadItem["values"][K]
  ) => void;
  onRemove: (workloadId: string) => void;
}

function ProvenanceBadge({ provenance }: { provenance: FieldProvenanceEntry }) {
  const statusStyles: Record<
    FieldProvenanceStatus,
    { label: string; className: string; icon: React.ReactNode }
  > = {
    provided: {
      label: "Provided by you",
      className: "border-teal-200 bg-teal-50 text-teal-800",
      icon: <CheckCircle2 className="h-3 w-3" aria-hidden="true" />,
    },
    inferred: {
      label: `AI inferred (${provenance.confidence})`,
      className: "border-sky-200 bg-sky-50 text-sky-800",
      icon: <Sparkles className="h-3 w-3" aria-hidden="true" />,
    },
    needs_confirmation: {
      label: "Needs confirmation",
      className: "border-amber-200 bg-amber-50 text-amber-800",
      icon: <HelpCircle className="h-3 w-3" aria-hidden="true" />,
    },
    missing: {
      label: "Missing information",
      className: "border-rose-200 bg-rose-50 text-rose-800",
      icon: <AlertTriangle className="h-3 w-3" aria-hidden="true" />,
    },
  };

  const style = statusStyles[provenance.status];

  return (
    <span
      title={provenance.reason}
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${style.className}`}
    >
      {style.icon}
      <span>{style.label}</span>
    </span>
  );
}

function FieldHeader({
  htmlFor,
  label,
  provenance,
}: {
  htmlFor: string;
  label: string;
  provenance: FieldProvenanceEntry;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      <ProvenanceBadge provenance={provenance} />
    </div>
  );
}

function FieldFooterNote({
  error,
  provenance,
}: {
  error?: string;
  provenance: FieldProvenanceEntry;
}) {
  if (error) {
    return (
      <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
        {error}
      </p>
    );
  }
  if (
    (provenance.status === "inferred" ||
      provenance.status === "needs_confirmation") &&
    provenance.reason
  ) {
    return (
      <p className="mt-1.5 text-[11px] leading-snug text-slate-500">
        {provenance.reason}
      </p>
    );
  }
  return null;
}

export function ExtractionReviewCard({
  index,
  item,
  errors,
  onUpdateField,
  onRemove,
}: ExtractionReviewCardProps) {
  const { values, fieldProvenance } = item;
  const selectedProvider = values.provider ?? "";
  const availableModels = getModelsForProvider(selectedProvider);

  const missingCount = item.missingFields.length;
  const confirmationCount = item.needsConfirmationFields.length;
  const inferredCount = item.inferredFields.length;

  const parseNumericInput = (raw: string): number | null => {
    if (raw.trim() === "") return null;
    const parsed = Number(raw);
    return Number.isNaN(parsed) ? null : parsed;
  };

  return (
    <Card className="border-slate-200 bg-slate-50/40">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-5 py-4 rounded-t-xl">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-teal-700 px-2 font-mono text-xs font-semibold text-white">
            Extracted #{index + 1}
          </span>
          <h4 className="text-sm font-semibold text-slate-900">
            {values.name?.trim() || "Unnamed Workload"}
          </h4>
          {inferredCount > 0 && (
            <span className="rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-800">
              {inferredCount} inferred
            </span>
          )}
          {confirmationCount > 0 && (
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
              {confirmationCount} needs confirmation
            </span>
          )}
          {missingCount > 0 && (
            <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-800">
              {missingCount} missing
            </span>
          )}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onRemove(item.id)}
          aria-label={`Remove extracted workload ${index + 1}`}
          className="text-slate-500 hover:bg-red-50 hover:text-red-700"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          <span>Remove</span>
        </Button>
      </CardHeader>

      <CardContent className="space-y-5 p-5">
        {item.clarificationMessages.length > 0 && (
          <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
            <p className="font-semibold">Clarifications for this workload:</p>
            <ul className="mt-1 list-disc pl-4 space-y-0.5">
              {item.clarificationMessages.map((msg) => (
                <li key={msg}>{msg}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <FieldHeader
              htmlFor={`review-${item.id}-name`}
              label="Workload Name"
              provenance={fieldProvenance.name}
            />
            <Input
              id={`review-${item.id}-name`}
              value={values.name ?? ""}
              onChange={(e) =>
                onUpdateField(
                  item.id,
                  "name",
                  e.target.value.trim() ? e.target.value : null
                )
              }
              placeholder="Enter workload name"
              hasError={Boolean(errors?.name)}
              className="mt-1.5"
            />
            <FieldFooterNote
              error={errors?.name}
              provenance={fieldProvenance.name}
            />
          </div>

          <div>
            <FieldHeader
              htmlFor={`review-${item.id}-provider`}
              label="AI Provider"
              provenance={fieldProvenance.provider}
            />
            <Select
              id={`review-${item.id}-provider`}
              value={selectedProvider}
              onChange={(e) =>
                onUpdateField(
                  item.id,
                  "provider",
                  (e.target.value || null) as ProviderId | null
                )
              }
              hasError={Boolean(errors?.provider)}
              className="mt-1.5"
            >
              <option value="">Select provider...</option>
              {PROVIDERS_CATALOG.map((provider) => (
                <option key={provider.id} value={provider.id}>
                  {provider.label}
                </option>
              ))}
            </Select>
            <FieldFooterNote
              error={errors?.provider}
              provenance={fieldProvenance.provider}
            />
          </div>

          <div>
            <FieldHeader
              htmlFor={`review-${item.id}-model`}
              label="Current AI Model"
              provenance={fieldProvenance.model}
            />
            <Select
              id={`review-${item.id}-model`}
              value={values.model ?? ""}
              disabled={!selectedProvider}
              onChange={(e) =>
                onUpdateField(item.id, "model", e.target.value || null)
              }
              hasError={Boolean(errors?.model)}
              className="mt-1.5"
            >
              <option value="">
                {selectedProvider
                  ? "Select model..."
                  : "Select a provider first"}
              </option>
              {availableModels.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.label}
                </option>
              ))}
            </Select>
            <FieldFooterNote
              error={errors?.model}
              provenance={fieldProvenance.model}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <FieldHeader
              htmlFor={`review-${item.id}-monthlyRequests`}
              label="Monthly Requests"
              provenance={fieldProvenance.monthlyRequests}
            />
            <Input
              id={`review-${item.id}-monthlyRequests`}
              type="number"
              min={1}
              step={1}
              value={values.monthlyRequests ?? ""}
              onChange={(e) =>
                onUpdateField(
                  item.id,
                  "monthlyRequests",
                  parseNumericInput(e.target.value)
                )
              }
              placeholder="Missing — enter count"
              hasError={Boolean(errors?.monthlyRequests)}
              className="mt-1.5 font-mono"
            />
            <FieldFooterNote
              error={errors?.monthlyRequests}
              provenance={fieldProvenance.monthlyRequests}
            />
          </div>

          <div>
            <FieldHeader
              htmlFor={`review-${item.id}-avgInputTokens`}
              label="Avg Input Tokens"
              provenance={fieldProvenance.avgInputTokens}
            />
            <Input
              id={`review-${item.id}-avgInputTokens`}
              type="number"
              min={0}
              step={1}
              value={values.avgInputTokens ?? ""}
              onChange={(e) =>
                onUpdateField(
                  item.id,
                  "avgInputTokens",
                  parseNumericInput(e.target.value)
                )
              }
              placeholder="Missing — enter tokens"
              hasError={Boolean(errors?.avgInputTokens)}
              className="mt-1.5 font-mono"
            />
            <FieldFooterNote
              error={errors?.avgInputTokens}
              provenance={fieldProvenance.avgInputTokens}
            />
          </div>

          <div>
            <FieldHeader
              htmlFor={`review-${item.id}-avgOutputTokens`}
              label="Avg Output Tokens"
              provenance={fieldProvenance.avgOutputTokens}
            />
            <Input
              id={`review-${item.id}-avgOutputTokens`}
              type="number"
              min={0}
              step={1}
              value={values.avgOutputTokens ?? ""}
              onChange={(e) =>
                onUpdateField(
                  item.id,
                  "avgOutputTokens",
                  parseNumericInput(e.target.value)
                )
              }
              placeholder="Missing — enter tokens"
              hasError={Boolean(errors?.avgOutputTokens)}
              className="mt-1.5 font-mono"
            />
            <FieldFooterNote
              error={errors?.avgOutputTokens}
              provenance={fieldProvenance.avgOutputTokens}
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <FieldHeader
              htmlFor={`review-${item.id}-taskType`}
              label="Task Type"
              provenance={fieldProvenance.taskType}
            />
            <Select
              id={`review-${item.id}-taskType`}
              value={values.taskType ?? ""}
              onChange={(e) =>
                onUpdateField(
                  item.id,
                  "taskType",
                  (e.target.value || null) as TaskType | null
                )
              }
              hasError={Boolean(errors?.taskType)}
              className="mt-1.5"
            >
              <option value="">Select task type...</option>
              {TASK_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            <FieldFooterNote
              error={errors?.taskType}
              provenance={fieldProvenance.taskType}
            />
          </div>

          <div>
            <FieldHeader
              htmlFor={`review-${item.id}-qualityRequirement`}
              label="Quality Requirement"
              provenance={fieldProvenance.qualityRequirement}
            />
            <Select
              id={`review-${item.id}-qualityRequirement`}
              value={values.qualityRequirement ?? ""}
              onChange={(e) =>
                onUpdateField(
                  item.id,
                  "qualityRequirement",
                  (e.target.value || null) as QualityRequirement | null
                )
              }
              hasError={Boolean(errors?.qualityRequirement)}
              className="mt-1.5"
            >
              <option value="">Select quality tier...</option>
              {QUALITY_REQUIREMENT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            <FieldFooterNote
              error={errors?.qualityRequirement}
              provenance={fieldProvenance.qualityRequirement}
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <FieldHeader
              htmlFor={`review-${item.id}-repeatedInputPrefixPct`}
              label="Repeated Input Prefix (0–100%)"
              provenance={fieldProvenance.repeatedInputPrefixPct}
            />
            <Input
              id={`review-${item.id}-repeatedInputPrefixPct`}
              type="number"
              min={0}
              max={100}
              step={1}
              value={values.repeatedInputPrefixPct ?? ""}
              onChange={(e) =>
                onUpdateField(
                  item.id,
                  "repeatedInputPrefixPct",
                  parseNumericInput(e.target.value)
                )
              }
              placeholder="Missing — e.g., 0 to 100"
              hasError={Boolean(errors?.repeatedInputPrefixPct)}
              className="mt-1.5 font-mono"
            />
            <FieldFooterNote
              error={errors?.repeatedInputPrefixPct}
              provenance={fieldProvenance.repeatedInputPrefixPct}
            />
          </div>

          <div>
            <FieldHeader
              htmlFor={`review-${item.id}-batchableRequestsPct`}
              label="Wait Up to 24h (0–100%)"
              provenance={fieldProvenance.batchableRequestsPct}
            />
            <Input
              id={`review-${item.id}-batchableRequestsPct`}
              type="number"
              min={0}
              max={100}
              step={1}
              value={values.batchableRequestsPct ?? ""}
              onChange={(e) =>
                onUpdateField(
                  item.id,
                  "batchableRequestsPct",
                  parseNumericInput(e.target.value)
                )
              }
              placeholder="Missing — e.g., 0 to 100"
              hasError={Boolean(errors?.batchableRequestsPct)}
              className="mt-1.5 font-mono"
            />
            <FieldFooterNote
              error={errors?.batchableRequestsPct}
              provenance={fieldProvenance.batchableRequestsPct}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
