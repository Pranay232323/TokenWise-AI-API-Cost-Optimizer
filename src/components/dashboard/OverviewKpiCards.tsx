"use client";

import {
  AlertTriangle,
  BarChart3,
  Calendar,
  DollarSign,
  Info,
  Layers,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatUsd } from "@/lib/calculator/precision";
import type {
  BillingPeriod,
  DashboardOverviewMetrics,
} from "@/lib/dashboard/transformers";

interface OverviewKpiCardsProps {
  metrics: DashboardOverviewMetrics;
  billingPeriod: BillingPeriod;
}

export function OverviewKpiCards({
  metrics,
  billingPeriod,
}: OverviewKpiCardsProps) {
  const primarySpend =
    billingPeriod === "monthly"
      ? metrics.totalMonthlyBaselineUsd
      : metrics.totalAnnualBaselineUsd;
  const secondarySpend =
    billingPeriod === "monthly"
      ? metrics.totalAnnualBaselineUsd
      : metrics.totalMonthlyBaselineUsd;

  const partialSuffix = metrics.isPartialEstimate ? " (Partial Estimate)" : "";

  return (
    <div className="space-y-4">
      {metrics.isPartialEstimate && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-950"
        >
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <span>
            <strong>Partial estimate:</strong>{" "}
            {metrics.unavailableWorkloadsCount} workload
            {metrics.unavailableWorkloadsCount === 1 ? " has" : "s have"}{" "}
            unavailable, unknown, or self-hosted pricing and{" "}
            {metrics.unavailableWorkloadsCount === 1 ? "is" : "are"} excluded from
            the combined dollar totals below rather than assumed to cost $0.
          </span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">
                {billingPeriod === "monthly"
                  ? "Est. Monthly Spending"
                  : "Est. Annual Spending"}
                {partialSuffix}
              </p>
              <DollarSign
                className="h-4 w-4 text-teal-700"
                aria-hidden="true"
              />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
              {primarySpend !== null
                ? formatUsd(primarySpend)
                : "Pricing unavailable"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {metrics.hasAnyPricedWorkloads
                ? metrics.isPartialEstimate
                  ? `Partial total across ${metrics.pricedWorkloadsCount} priced workload${
                      metrics.pricedWorkloadsCount === 1 ? "" : "s"
                    }`
                  : `Complete total across ${metrics.pricedWorkloadsCount} workload${
                      metrics.pricedWorkloadsCount === 1 ? "" : "s"
                    }`
                : "No verified pricing available"}
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">
                {billingPeriod === "monthly"
                  ? "Est. Annual Run Rate"
                  : "Est. Monthly Equivalent"}
              </p>
              <Calendar
                className="h-4 w-4 text-teal-700"
                aria-hidden="true"
              />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
              {secondarySpend !== null
                ? formatUsd(secondarySpend)
                : "Pricing unavailable"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {billingPeriod === "monthly"
                ? "12-month baseline projection"
                : "Monthly baseline average"}
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">
                Workloads Analyzed
              </p>
              <Layers className="h-4 w-4 text-teal-700" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
              {metrics.totalWorkloadsCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {metrics.pricedWorkloadsCount} with verified pricing
            </p>
          </CardContent>
        </Card>

        <Card
          className={
            metrics.unavailableWorkloadsCount > 0
              ? "border-amber-200 bg-amber-50/40"
              : "border-slate-200 bg-white"
          }
        >
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-600">
                Unavailable / Incomplete Pricing
              </p>
              {metrics.unavailableWorkloadsCount > 0 ? (
                <AlertTriangle
                  className="h-4 w-4 text-amber-700"
                  aria-hidden="true"
                />
              ) : (
                <BarChart3
                  className="h-4 w-4 text-teal-700"
                  aria-hidden="true"
                />
              )}
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
              {metrics.unavailableWorkloadsCount}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {metrics.unavailableWorkloadsCount > 0
                ? "Excluded from dollar totals (never $0)"
                : "All workloads priced from verified rates"}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
