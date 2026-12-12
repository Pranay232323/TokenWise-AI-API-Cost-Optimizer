"use client";

import { Activity, Cpu, Layers, ShieldCheck } from "lucide-react";
import { getProviderLabel } from "@/config/providers";
import { formatCompactNumber } from "@/lib/utils";
import { workloadItemSchema } from "@/schemas/workload";
import type { ProviderId, WorkloadDataOrigin, WorkloadInput } from "@/types/workload";

interface WorkloadSummaryBarProps {
  workloads: WorkloadInput[];
  dataOrigin: WorkloadDataOrigin;
}

function toFiniteNumber(value: number | "" | undefined): number {
  if (value === "" || value === undefined) return 0;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function WorkloadSummaryBar({
  workloads,
  dataOrigin,
}: WorkloadSummaryBarProps) {
  const validCount = workloads.filter(
    (item) => workloadItemSchema.safeParse(item).success
  ).length;

  const totalMonthlyRequests = workloads.reduce(
    (sum, item) => sum + toFiniteNumber(item.monthlyRequests),
    0
  );

  const totalMonthlyTokens = workloads.reduce((sum, item) => {
    const reqs = toFiniteNumber(item.monthlyRequests);
    const inputTokens = toFiniteNumber(item.avgInputTokens);
    const outputTokens = toFiniteNumber(item.avgOutputTokens);
    return sum + reqs * (inputTokens + outputTokens);
  }, 0);

  const selectedProviders = Array.from(
    new Set(
      workloads
        .map((w) => w.provider)
        .filter((p): p is ProviderId => p !== "")
    )
  );

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-slate-900">
            Configured Workload Summary
          </h3>
          {dataOrigin === "example" ? (
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
              Example Data
            </span>
          ) : (
            <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-medium text-teal-800">
              Workspace Draft
            </span>
          )}
        </div>
        <p className="text-xs text-slate-500">
          Cost calculation and model recommendations activate in upcoming milestones.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Layers className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            <span>Workloads</span>
          </div>
          <p className="mt-1.5 font-mono text-lg font-semibold text-slate-900">
            {workloads.length}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {validCount} of {workloads.length} ready &amp; valid
          </p>
        </div>

        <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Activity className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            <span>Monthly Requests</span>
          </div>
          <p className="mt-1.5 font-mono text-lg font-semibold text-slate-900">
            {formatCompactNumber(totalMonthlyRequests)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Across all workload lines
          </p>
        </div>

        <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Cpu className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            <span>Est. Monthly Tokens</span>
          </div>
          <p className="mt-1.5 font-mono text-lg font-semibold text-slate-900">
            {formatCompactNumber(totalMonthlyTokens)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Input + output volume
          </p>
        </div>

        <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            <span>Selected Providers</span>
          </div>
          <p className="mt-1.5 text-sm font-semibold text-slate-900 truncate">
            {selectedProviders.length > 0
              ? selectedProviders.map((p) => getProviderLabel(p)).join(", ")
              : "None selected"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {selectedProviders.length} provider
            {selectedProviders.length === 1 ? "" : "s"} configured
          </p>
        </div>
      </div>
    </div>
  );
}
