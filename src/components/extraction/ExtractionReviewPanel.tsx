"use client";

import { AlertCircle, Check, Info, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ExtractionReviewCard,
  type ReviewFieldErrors,
} from "@/components/extraction/ExtractionReviewCard";
import type {
  ExtractedWorkloadItem,
  ExtractionBudgetStatus,
  WorkloadFieldKey,
} from "@/types/extraction";

interface ExtractionReviewPanelProps {
  workloads: ExtractedWorkloadItem[];
  clarificationMessages: string[];
  budgetStatus?: ExtractionBudgetStatus;
  reviewErrors: Record<string, ReviewFieldErrors>;
  validationErrorBanner: string | null;
  onUpdateField: <K extends WorkloadFieldKey>(
    workloadId: string,
    field: K,
    value: ExtractedWorkloadItem["values"][K]
  ) => void;
  onRemoveWorkload: (workloadId: string) => void;
  onConfirmWorkloads: () => void;
  onDiscardReview: () => void;
}

export function ExtractionReviewPanel({
  workloads,
  clarificationMessages,
  budgetStatus,
  reviewErrors,
  validationErrorBanner,
  onUpdateField,
  onRemoveWorkload,
  onConfirmWorkloads,
  onDiscardReview,
}: ExtractionReviewPanelProps) {
  return (
    <div
      aria-label="Extracted workloads review"
      className="space-y-5 rounded-xl border border-teal-200/80 bg-teal-50/20 p-4 sm:p-6"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h4 className="text-base font-semibold text-slate-900">
            Review Extracted Workloads ({workloads.length})
          </h4>
          <p className="mt-0.5 text-xs text-slate-600">
            Verify AI-inferred fields, supply any missing values, and confirm
            before inserting into your workload optimizer.
          </p>
        </div>

        {budgetStatus && (
          <p className="font-mono text-[11px] text-slate-500">
            Remaining daily extraction quota: {budgetStatus.remainingRequestsToday}/
            {budgetStatus.dailyRequestLimit} requests
          </p>
        )}
      </div>

      {clarificationMessages.length > 0 && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-950"
        >
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="font-semibold">AI Extraction Notes &amp; Clarifications</p>
            <ul className="list-disc space-y-0.5 pl-4">
              {clarificationMessages.map((msg) => (
                <li key={msg}>{msg}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {workloads.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-5 text-center text-sm text-slate-600">
          No workload records remain in this extraction draft. Edit your
          description above to retry, or add workloads directly in the manual
          form.
        </div>
      ) : (
        <div className="space-y-4">
          {workloads.map((item, idx) => (
            <ExtractionReviewCard
              key={item.id}
              index={idx}
              item={item}
              errors={reviewErrors[item.id]}
              onUpdateField={onUpdateField}
              onRemove={onRemoveWorkload}
            />
          ))}
        </div>
      )}

      {validationErrorBanner && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50/80 p-3.5 text-xs text-red-900"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
            aria-hidden="true"
          />
          <span>{validationErrorBanner}</span>
        </div>
      )}

      <div className="flex flex-col-reverse gap-3 border-t border-slate-200/80 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <Button type="button" variant="ghost" size="sm" onClick={onDiscardReview}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Discard Draft
        </Button>

        <Button
          type="button"
          size="lg"
          disabled={workloads.length === 0}
          onClick={onConfirmWorkloads}
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          Use These Workloads
        </Button>
      </div>
    </div>
  );
}
