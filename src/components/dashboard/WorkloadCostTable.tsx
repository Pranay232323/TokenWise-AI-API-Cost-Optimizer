"use client";

import { ArrowUpDown, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatPercent, formatUsd } from "@/lib/calculator/precision";
import type {
  CostSortDirection,
  DashboardWorkloadRow,
} from "@/lib/dashboard/transformers";
import { formatCompactNumber } from "@/lib/utils";

interface WorkloadCostTableProps {
  rows: DashboardWorkloadRow[];
  sortDirection: CostSortDirection;
  onToggleSort: () => void;
}

function StatusBadge({ row }: { row: DashboardWorkloadRow }) {
  if (row.status === "calculated") {
    return <Badge variant="default">Verified</Badge>;
  }
  if (row.status === "not_applicable") {
    return <Badge variant="amber">API Pricing N/A (Self-Hosted)</Badge>;
  }
  return <Badge variant="amber">Pricing unavailable</Badge>;
}

export function WorkloadCostTable({
  rows,
  sortDirection,
  onToggleSort,
}: WorkloadCostTableProps) {
  const pricedRows = rows.filter((r) => r.monthlyCostUsd !== null);
  const highestSpendWorkloadId =
    pricedRows.length > 1
      ? pricedRows.reduce((max, cur) =>
          (cur.monthlyCostUsd ?? 0) > (max.monthlyCostUsd ?? 0) ? cur : max
        ).workloadId
      : null;

  return (
    <Card className="border-slate-200 bg-white">
      <CardHeader className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base">Workload Cost Breakdown</CardTitle>
          <CardDescription className="mt-0.5">
            Compare baseline monthly and annual spend across each configured
            workload. Unavailable rates are never counted as $0.
          </CardDescription>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onToggleSort}
          aria-label={`Sort workloads by monthly cost (${
            sortDirection === "desc" ? "highest first" : "lowest first"
          })`}
        >
          <ArrowUpDown className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
          <span>
            Sort by cost:{" "}
            {sortDirection === "desc" ? "Highest first" : "Lowest first"}
          </span>
        </Button>
      </CardHeader>

      <CardContent className="p-0">
        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                <th scope="col" className="px-5 py-3">
                  Workload
                </th>
                <th scope="col" className="px-4 py-3">
                  Provider
                </th>
                <th scope="col" className="px-4 py-3">
                  Model
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Monthly Requests
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Est. Monthly Cost
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Est. Annual Cost
                </th>
                <th scope="col" className="px-5 py-3">
                  Pricing Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => {
                const isTopSpend =
                  row.workloadId === highestSpendWorkloadId &&
                  (row.monthlyCostUsd ?? 0) > 0;

                return (
                  <tr
                    key={row.workloadId}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-3.5 align-top">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900">
                          {row.workloadName}
                        </span>
                        {isTopSpend && (
                          <span className="rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[10px] font-medium text-teal-800">
                            Highest spend
                          </span>
                        )}
                      </div>
                      {row.shareOfPricedSpendPct !== null && (
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {formatPercent(row.shareOfPricedSpendPct)} of priced
                          spend
                        </p>
                      )}
                      {row.tieredPricingNote && (
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {row.tieredPricingNote}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top text-slate-700">
                      {row.providerLabel}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <span className="font-mono text-slate-800">
                        {row.modelLabel}
                      </span>
                      {row.officialSourceUrl && (
                        <a
                          href={row.officialSourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-0.5 flex items-center gap-1 text-[11px] text-teal-700 hover:underline"
                        >
                          <span>Source</span>
                          <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                        </a>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top text-right font-mono text-slate-800">
                      {formatCompactNumber(row.monthlyRequests)}
                    </td>
                    <td className="px-4 py-3.5 align-top text-right font-mono font-semibold text-slate-900">
                      {row.monthlyCostUsd !== null ? (
                        formatUsd(row.monthlyCostUsd)
                      ) : (
                        <span className="font-sans text-xs font-medium text-amber-800">
                          Pricing unavailable
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top text-right font-mono text-slate-700">
                      {row.annualCostUsd !== null ? (
                        formatUsd(row.annualCostUsd)
                      ) : (
                        <span className="font-sans text-xs text-slate-400">
                          —
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 align-top">
                      <StatusBadge row={row} />
                      {row.status !== "calculated" && (
                        <p className="mt-1 max-w-xs text-[11px] leading-snug text-amber-900">
                          {row.statusMessage}
                        </p>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Card Stack */}
        <div className="divide-y divide-slate-100 md:hidden">
          {rows.map((row) => {
            const isTopSpend =
              row.workloadId === highestSpendWorkloadId &&
              (row.monthlyCostUsd ?? 0) > 0;

            return (
              <div key={row.workloadId} className="space-y-3 p-4 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-semibold text-slate-900">
                        {row.workloadName}
                      </p>
                      {isTopSpend && (
                        <span className="rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[10px] font-medium text-teal-800">
                          Highest spend
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-slate-600">
                      {row.providerLabel} ·{" "}
                      <span className="font-mono">{row.modelLabel}</span>
                    </p>
                  </div>
                  <StatusBadge row={row} />
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2.5">
                  <div>
                    <p className="text-[10px] uppercase text-slate-500">
                      Requests/mo
                    </p>
                    <p className="mt-0.5 font-mono font-semibold text-slate-900">
                      {formatCompactNumber(row.monthlyRequests)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-slate-500">
                      Monthly
                    </p>
                    <p className="mt-0.5 font-mono font-semibold text-slate-900">
                      {row.monthlyCostUsd !== null
                        ? formatUsd(row.monthlyCostUsd)
                        : "Pricing unavailable"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-slate-500">
                      Annual
                    </p>
                    <p className="mt-0.5 font-mono font-semibold text-slate-900">
                      {row.annualCostUsd !== null
                        ? formatUsd(row.annualCostUsd)
                        : "—"}
                    </p>
                  </div>
                </div>

                {row.status !== "calculated" && (
                  <p className="text-[11px] leading-snug text-amber-900">
                    {row.statusMessage}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
