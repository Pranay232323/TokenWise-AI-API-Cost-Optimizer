import type {
  AlternativeModelComparison,
  BatchScenarioResult,
  CachingScenarioResult,
  CombinedOptimizationResult,
  CommittedCapacityScenarioResult,
  CostEngineWorkloadInput,
  PortfolioCostSummary,
  RoutingScenarioResult,
  WorkloadCostAnalysis,
} from "@/lib/calculator/cost-engine";
import { divRoundHalfUp, fromScaled, toScaled } from "@/lib/calculator/precision";
import type { PricingStatus } from "@/types/pricing";

export type BillingPeriod = "monthly" | "annual";
export type CostSortDirection = "desc" | "asc";

export interface DashboardOverviewMetrics {
  totalWorkloadsCount: number;
  pricedWorkloadsCount: number;
  unavailableWorkloadsCount: number;
  isPartialEstimate: boolean;
  hasAnyPricedWorkloads: boolean;
  totalMonthlyBaselineUsd: number | null;
  totalAnnualBaselineUsd: number | null;
  totalMonthlyOptimizedUsd: number | null;
  totalAnnualOptimizedUsd: number | null;
  totalMonthlyCombinedSavingsUsd: number | null;
  totalAnnualCombinedSavingsUsd: number | null;
  totalRoutingMonthlySavingsUsd: number | null;
  totalMeterlineExtraMonthlySavingsUsd: number | null;
  totalBestOpportunityMonthlySavingsUsd: number | null;
  totalBestOpportunityAnnualSavingsUsd: number | null;
}

export interface DashboardWorkloadRow {
  workloadId: string;
  workloadName: string;
  providerLabel: string;
  modelId: string;
  modelLabel: string;
  monthlyRequests: number;
  monthlyCostUsd: number | null;
  annualCostUsd: number | null;
  displayCostUsd: number | null;
  shareOfPricedSpendPct: number | null;
  status: WorkloadCostAnalysis["status"];
  pricingStatus: PricingStatus | "missing_catalog_entry";
  statusMessage: string;
  officialSourceUrl: string | null;
  tieredPricingNote?: string;
}

export interface WorkloadSpendChartPoint {
  workloadId: string;
  name: string;
  providerLabel: string;
  modelLabel: string;
  costUsd: number;
  sharePct: number;
}

export interface InputOutputSplitPoint {
  key: "input" | "output";
  label: string;
  costUsd: number;
  sharePct: number;
}

export interface ProviderModelSpendPoint {
  groupKey: string;
  label: string;
  providerLabel: string;
  modelLabel: string;
  workloadCount: number;
  costUsd: number;
  sharePct: number;
}

export interface WorkloadOptimizationSummary {
  workloadId: string;
  workloadName: string;
  providerLabel: string;
  modelLabel: string;
  status: WorkloadCostAnalysis["status"];
  statusMessage: string;
  baselineMonthlyCostUsd: number | null;
  baselineAnnualCostUsd: number | null;
  caching: CachingScenarioResult | null;
  batch: BatchScenarioResult | null;
  routing: RoutingScenarioResult | null;
  committedCapacity: CommittedCapacityScenarioResult | null;
  combinedOptimization: CombinedOptimizationResult | null;
  alternatives: AlternativeModelComparison[];
}

const TWELVE = BigInt(12);
const ONE_HUNDRED = BigInt(100);
const SCALE = BigInt(10) ** BigInt(12);

export function scaleCostForPeriod(
  monthlyCostUsd: number,
  period: BillingPeriod
): number {
  if (period === "monthly") return monthlyCostUsd;
  return fromScaled(toScaled(monthlyCostUsd) * TWELVE);
}

function computeSharePct(partUsd: number, totalUsd: number): number {
  if (totalUsd <= 0 || partUsd <= 0) return 0;
  const pctScaled = divRoundHalfUp(
    toScaled(partUsd) * ONE_HUNDRED * SCALE,
    toScaled(totalUsd)
  );
  return fromScaled(pctScaled, 1);
}

export function buildDashboardOverviewMetrics(
  portfolio: PortfolioCostSummary
): DashboardOverviewMetrics {
  const unavailableWorkloadsCount =
    portfolio.unavailableCount + portfolio.invalidCount;

  const totalAnnualCombinedSavingsUsd =
    portfolio.totalCombinedMonthlySavingsUsd !== null
      ? fromScaled(toScaled(portfolio.totalCombinedMonthlySavingsUsd) * TWELVE)
      : null;

  const totalBestOpportunityAnnualSavingsUsd =
    portfolio.totalBestOpportunityMonthlySavingsUsd !== null
      ? fromScaled(
          toScaled(portfolio.totalBestOpportunityMonthlySavingsUsd) * TWELVE
        )
      : null;

  return {
    totalWorkloadsCount: portfolio.workloads.length,
    pricedWorkloadsCount: portfolio.calculatedCount,
    unavailableWorkloadsCount,
    isPartialEstimate: portfolio.hasPartialPricingWarning,
    hasAnyPricedWorkloads: portfolio.calculatedCount > 0,
    totalMonthlyBaselineUsd: portfolio.totalMonthlyBaselineUsd,
    totalAnnualBaselineUsd: portfolio.totalAnnualBaselineUsd,
    totalMonthlyOptimizedUsd: portfolio.totalMonthlyOptimizedUsd,
    totalAnnualOptimizedUsd: portfolio.totalAnnualOptimizedUsd,
    totalMonthlyCombinedSavingsUsd: portfolio.totalCombinedMonthlySavingsUsd,
    totalAnnualCombinedSavingsUsd,
    totalRoutingMonthlySavingsUsd: portfolio.totalRoutingMonthlySavingsUsd,
    totalMeterlineExtraMonthlySavingsUsd:
      portfolio.totalMeterlineExtraMonthlySavingsUsd,
    totalBestOpportunityMonthlySavingsUsd:
      portfolio.totalBestOpportunityMonthlySavingsUsd,
    totalBestOpportunityAnnualSavingsUsd,
  };
}

export function buildWorkloadTableRows(
  portfolio: PortfolioCostSummary,
  inputs: readonly CostEngineWorkloadInput[],
  sortDirection: CostSortDirection = "desc",
  period: BillingPeriod = "monthly"
): DashboardWorkloadRow[] {
  const requestsById = new Map<string, number>();
  for (const input of inputs) {
    requestsById.set(input.id, input.monthlyRequests);
  }

  const totalMonthly = portfolio.totalMonthlyBaselineUsd ?? 0;

  const rows: DashboardWorkloadRow[] = portfolio.workloads.map((analysis) => {
    const monthlyCostUsd =
      analysis.status === "calculated" && analysis.baseline
        ? analysis.baseline.monthlyTotalCostUsd
        : null;
    const annualCostUsd =
      analysis.status === "calculated" && analysis.baseline
        ? analysis.baseline.annualTotalCostUsd
        : null;
    const displayCostUsd =
      period === "monthly" ? monthlyCostUsd : annualCostUsd;

    const shareOfPricedSpendPct =
      monthlyCostUsd !== null && totalMonthly > 0
        ? computeSharePct(monthlyCostUsd, totalMonthly)
        : null;

    return {
      workloadId: analysis.workloadId,
      workloadName: analysis.workloadName,
      providerLabel: analysis.providerLabel,
      modelId: analysis.modelId,
      modelLabel: analysis.modelLabel,
      monthlyRequests: requestsById.get(analysis.workloadId) ?? 0,
      monthlyCostUsd,
      annualCostUsd,
      displayCostUsd,
      shareOfPricedSpendPct,
      status: analysis.status,
      pricingStatus: analysis.pricingStatus,
      statusMessage: analysis.statusMessage,
      officialSourceUrl: analysis.pricingRecord?.officialSourceUrl || null,
      tieredPricingNote: analysis.pricingRecord?.tieredPricingNote,
    };
  });

  // Always keep priced workloads sorted before unpriced/unavailable workloads
  // so unavailable items are never mixed as $0.
  return rows.sort((a, b) => {
    if (a.monthlyCostUsd === null && b.monthlyCostUsd === null) return 0;
    if (a.monthlyCostUsd === null) return 1;
    if (b.monthlyCostUsd === null) return -1;
    return sortDirection === "desc"
      ? b.monthlyCostUsd - a.monthlyCostUsd
      : a.monthlyCostUsd - b.monthlyCostUsd;
  });
}

export function buildSpendingDistributionData(
  portfolio: PortfolioCostSummary,
  period: BillingPeriod = "monthly"
): WorkloadSpendChartPoint[] {
  const totalMonthly = portfolio.totalMonthlyBaselineUsd ?? 0;

  return portfolio.workloads
    .filter(
      (w): w is WorkloadCostAnalysis & { baseline: NonNullable<WorkloadCostAnalysis["baseline"]> } =>
        w.status === "calculated" && w.baseline !== null
    )
    .map((w) => {
      const costUsd =
        period === "monthly"
          ? w.baseline.monthlyTotalCostUsd
          : w.baseline.annualTotalCostUsd;

      return {
        workloadId: w.workloadId,
        name: w.workloadName,
        providerLabel: w.providerLabel,
        modelLabel: w.modelLabel,
        costUsd,
        sharePct: computeSharePct(w.baseline.monthlyTotalCostUsd, totalMonthly),
      };
    })
    .sort((a, b) => b.costUsd - a.costUsd);
}

export function buildInputOutputSplitData(
  portfolio: PortfolioCostSummary,
  period: BillingPeriod = "monthly"
): InputOutputSplitPoint[] {
  if (
    portfolio.calculatedCount === 0 ||
    portfolio.totalMonthlyInputUsd === null ||
    portfolio.totalMonthlyOutputUsd === null
  ) {
    return [];
  }

  const inputUsd = scaleCostForPeriod(portfolio.totalMonthlyInputUsd, period);
  const outputUsd = scaleCostForPeriod(portfolio.totalMonthlyOutputUsd, period);
  const totalUsd = fromScaled(toScaled(inputUsd) + toScaled(outputUsd));

  if (totalUsd <= 0) {
    return [];
  }

  return [
    {
      key: "input",
      label: "Input Tokens",
      costUsd: inputUsd,
      sharePct: computeSharePct(inputUsd, totalUsd),
    },
    {
      key: "output",
      label: "Output Tokens",
      costUsd: outputUsd,
      sharePct: computeSharePct(outputUsd, totalUsd),
    },
  ];
}

export function buildProviderModelComparisonData(
  portfolio: PortfolioCostSummary,
  period: BillingPeriod = "monthly"
): ProviderModelSpendPoint[] {
  const totalMonthly = portfolio.totalMonthlyBaselineUsd ?? 0;

  const groups = new Map<
    string,
    {
      groupKey: string;
      providerLabel: string;
      modelLabel: string;
      workloadCount: number;
      monthlyCostScaled: bigint;
      periodCostScaled: bigint;
    }
  >();

  for (const w of portfolio.workloads) {
    if (w.status !== "calculated" || !w.baseline) continue;

    const groupKey = `${w.providerId}:${w.modelId}`;
    const existing = groups.get(groupKey);
    const monthlyScaled = toScaled(w.baseline.monthlyTotalCostUsd);
    const periodScaled = toScaled(
      period === "monthly"
        ? w.baseline.monthlyTotalCostUsd
        : w.baseline.annualTotalCostUsd
    );

    if (existing) {
      existing.workloadCount += 1;
      existing.monthlyCostScaled += monthlyScaled;
      existing.periodCostScaled += periodScaled;
    } else {
      groups.set(groupKey, {
        groupKey,
        providerLabel: w.providerLabel,
        modelLabel: w.modelLabel,
        workloadCount: 1,
        monthlyCostScaled: monthlyScaled,
        periodCostScaled: periodScaled,
      });
    }
  }

  return Array.from(groups.values())
    .map((group) => {
      const monthlyUsd = fromScaled(group.monthlyCostScaled);
      return {
        groupKey: group.groupKey,
        label: `${group.providerLabel} · ${group.modelLabel}`,
        providerLabel: group.providerLabel,
        modelLabel: group.modelLabel,
        workloadCount: group.workloadCount,
        costUsd: fromScaled(group.periodCostScaled),
        sharePct: computeSharePct(monthlyUsd, totalMonthly),
      };
    })
    .sort((a, b) => b.costUsd - a.costUsd);
}

export function buildOptimizationSummaries(
  portfolio: PortfolioCostSummary
): WorkloadOptimizationSummary[] {
  return portfolio.workloads.map((w) => ({
    workloadId: w.workloadId,
    workloadName: w.workloadName,
    providerLabel: w.providerLabel,
    modelLabel: w.modelLabel,
    status: w.status,
    statusMessage: w.statusMessage,
    baselineMonthlyCostUsd: w.baseline?.monthlyTotalCostUsd ?? null,
    baselineAnnualCostUsd: w.baseline?.annualTotalCostUsd ?? null,
    caching: w.caching,
    batch: w.batch,
    routing: w.routing,
    committedCapacity: w.committedCapacity,
    combinedOptimization: w.combinedOptimization,
    alternatives: w.alternatives,
  }));
}
