"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUp, BarChart3, Calculator } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LeadCaptureCard } from "@/components/dashboard/LeadCaptureCard";
import { OptimizationOpportunitiesPanel } from "@/components/dashboard/OptimizationOpportunitiesPanel";
import { OverviewKpiCards } from "@/components/dashboard/OverviewKpiCards";
import { SpendingChartsGrid } from "@/components/dashboard/SpendingChartsGrid";
import { WorkloadCostTable } from "@/components/dashboard/WorkloadCostTable";
import { PRICING_CATALOG_METADATA } from "@/config/pricing-catalog";
import {
  calculatePortfolioCost,
  type CostEngineWorkloadInput,
} from "@/lib/calculator/cost-engine";
import {
  buildDashboardOverviewMetrics,
  buildInputOutputSplitData,
  buildOptimizationSummaries,
  buildProviderModelComparisonData,
  buildSpendingDistributionData,
  buildWorkloadTableRows,
  type BillingPeriod,
  type CostSortDirection,
} from "@/lib/dashboard/transformers";
import { workloadItemSchema } from "@/schemas/workload";
import type { WorkloadInput } from "@/types/workload";

interface ResultsDashboardProps {
  workloads: WorkloadInput[];
  readOnly?: boolean;
  savedCatalogVersion?: string;
  savedCatalogVerifiedDate?: string;
}

function toValidCostInput(
  item: WorkloadInput
): CostEngineWorkloadInput | null {
  const parsed = workloadItemSchema.safeParse(item);
  if (!parsed.success) return null;
  return parsed.data;
}

export function ResultsDashboard({
  workloads,
  readOnly = false,
  savedCatalogVersion,
  savedCatalogVerifiedDate,
}: ResultsDashboardProps) {
  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>("monthly");
  const [sortDirection, setSortDirection] = useState<CostSortDirection>("desc");

  const validInputs = workloads
    .map(toValidCostInput)
    .filter((item): item is CostEngineWorkloadInput => item !== null);

  if (validInputs.length === 0) {
    return (
      <section
        id="results-dashboard"
        aria-label="Cost analysis summary"
        className="space-y-4"
      >
        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Calculator
                  className="h-4 w-4 text-teal-700"
                  aria-hidden="true"
                />
                <CardTitle className="text-base">
                  Estimated API Spend &amp; Results Dashboard (USD)
                </CardTitle>
              </div>
              {!readOnly && (
                <Button asChild variant="outline" size="sm">
                  <Link href="#optimizer">Configure Workloads</Link>
                </Button>
              )}
            </div>
            <CardDescription className="pt-1">
              Complete at least one valid workload entry above (or load example
              workloads / extract from plain English) to populate the results
              dashboard, charts, and optimization opportunities.
            </CardDescription>
          </CardHeader>
        </Card>
      </section>
    );
  }

  const portfolio = calculatePortfolioCost(validInputs);
  const metrics = buildDashboardOverviewMetrics(portfolio);
  const tableRows = buildWorkloadTableRows(
    portfolio,
    validInputs,
    sortDirection,
    billingPeriod
  );
  const workloadSpendChart = buildSpendingDistributionData(
    portfolio,
    billingPeriod
  );
  const inputOutputSplit = buildInputOutputSplitData(portfolio, billingPeriod);
  const providerModelComparison = buildProviderModelComparisonData(
    portfolio,
    billingPeriod
  );
  const optimizationSummaries = buildOptimizationSummaries(portfolio);

  return (
    <section
      id="results-dashboard"
      aria-label="Cost analysis summary"
      className="space-y-5 pt-2"
    >
      {/* Dashboard Header & Interactions */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <BarChart3
              className="h-4 w-4 text-teal-700"
              aria-hidden="true"
            />
            <h3 className="text-base font-bold tracking-tight text-slate-900">
              Estimated API Cost Summary (USD)
            </h3>
            <Badge variant="outline">Currency: USD</Badge>
            {readOnly && (
              <Badge variant="secondary">Read-Only Shared Report</Badge>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Deterministic calculation using catalog v
            {PRICING_CATALOG_METADATA.catalogVersion} (verified{" "}
            {PRICING_CATALOG_METADATA.lastVerifiedDate})
          </p>
          {savedCatalogVersion &&
            savedCatalogVersion !== PRICING_CATALOG_METADATA.catalogVersion && (
              <p className="mt-1 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs text-amber-900">
                Shared under catalog v{savedCatalogVersion} (verified{" "}
                {savedCatalogVerifiedDate ?? "Unknown"}); recalculated with
                current catalog v{PRICING_CATALOG_METADATA.catalogVersion}.
              </p>
            )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="Billing period view"
            className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5"
          >
            <button
              type="button"
              onClick={() => setBillingPeriod("monthly")}
              aria-pressed={billingPeriod === "monthly"}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                billingPeriod === "monthly"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingPeriod("annual")}
              aria-pressed={billingPeriod === "annual"}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                billingPeriod === "annual"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Annual
            </button>
          </div>

          {!readOnly && (
            <Button asChild variant="outline" size="sm">
              <Link href="#optimizer">
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                Edit Workloads
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* A. Overview KPI Cards */}
      <OverviewKpiCards metrics={metrics} billingPeriod={billingPeriod} />

      {/* B. Workload Cost Breakdown Table */}
      <WorkloadCostTable
        rows={tableRows}
        sortDirection={sortDirection}
        onToggleSort={() =>
          setSortDirection((prev) => (prev === "desc" ? "asc" : "desc"))
        }
      />

      {/* C, D, E. Spending Distribution, Input/Output Split, Provider/Model Comparison */}
      <SpendingChartsGrid
        billingPeriod={billingPeriod}
        workloadSpend={workloadSpendChart}
        inputOutputSplit={inputOutputSplit}
        providerModelSpend={providerModelComparison}
        unavailableCount={metrics.unavailableWorkloadsCount}
      />

      {/* F. Optimization Opportunities + Preserved Limitations */}
      <OptimizationOpportunitiesPanel
        metrics={metrics}
        summaries={optimizationSummaries}
        billingPeriod={billingPeriod}
        readOnly={readOnly}
      />

      {/* G. Zero-Login Lead Capture & Public Report Emailing */}
      {!readOnly && (
        <LeadCaptureCard
          workloads={validInputs}
          monthlySavingsUsd={metrics.totalBestOpportunityMonthlySavingsUsd}
        />
      )}
    </section>
  );
}
