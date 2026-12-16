import {
  getModelPricingRecord,
  MODEL_PRICING_CATALOG,
} from "@/config/pricing-catalog";
import { getModelLabel, getProviderLabel } from "@/config/providers";
import {
  computeTokenCostScaled,
  divRoundHalfUp,
  fromScaled,
  splitByPercentageScaled,
  toScaled,
} from "@/lib/calculator/precision";
import type { ModelPricingRecord, PricingStatus } from "@/types/pricing";
import type { ProviderId, QualityRequirement, TaskType } from "@/types/workload";

export interface CostEngineWorkloadInput {
  id: string;
  name: string;
  provider: ProviderId | string;
  model: string;
  monthlyRequests: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedInputPrefixPct: number;
  batchableRequestsPct: number;
}

export interface BaselineCostResult {
  monthlyInputTokens: number;
  monthlyOutputTokens: number;
  monthlyInputCostUsd: number;
  monthlyOutputCostUsd: number;
  monthlyTotalCostUsd: number;
  annualTotalCostUsd: number;
}

export interface CachingScenarioResult {
  available: boolean;
  reason: string;
  cachedInputTokens: number;
  uncachedInputTokens: number;
  cachedInputCostUsd: number | null;
  uncachedInputCostUsd: number | null;
  totalInputCostUsd: number | null;
  outputCostUsd: number | null;
  monthlyTotalCostUsd: number | null;
  monthlySavingsUsd: number | null;
  savingsPercentage: number | null;
}

export interface BatchScenarioResult {
  available: boolean;
  reason: string;
  batchInputTokens: number;
  standardInputTokens: number;
  batchOutputTokens: number;
  standardOutputTokens: number;
  batchInputCostUsd: number | null;
  standardInputCostUsd: number | null;
  batchOutputCostUsd: number | null;
  standardOutputCostUsd: number | null;
  monthlyTotalCostUsd: number | null;
  monthlySavingsUsd: number | null;
  savingsPercentage: number | null;
}

export interface CombinedOptimizationResult {
  applicable: boolean;
  baselineMonthlyCostUsd: number;
  afterCachingMonthlyCostUsd: number;
  finalMonthlyCostUsd: number;
  finalAnnualCostUsd: number;
  cachingSavingsUsd: number;
  incrementalBatchSavingsUsd: number;
  totalMonthlySavingsUsd: number;
  totalAnnualSavingsUsd: number;
  totalSavingsPercentage: number;
  explanation: string;
}

export interface RoutingScenarioResult {
  available: boolean;
  routedSharePct: number;
  retainedSharePct: number;
  targetProviderLabel: string | null;
  targetModelId: string | null;
  targetModelLabel: string | null;
  monthlyTotalCostUsd: number | null;
  monthlySavingsUsd: number | null;
  savingsPercentage: number | null;
  rationale: string;
}

export interface CommittedCapacityScenarioResult {
  available: boolean;
  discountPercentage: number;
  listBaselineAfterDiscountUsd: number;
  standaloneMonthlySavingsUsd: number;
  incrementalOnCombinedSavingsUsd: number;
  finalMonthlyWithCombinedAndMeterlineUsd: number;
  finalAnnualWithCombinedAndMeterlineUsd: number;
  assumption: string;
}

export interface AlternativeModelComparison {
  providerId: ProviderId;
  providerLabel: string;
  modelId: string;
  modelLabel: string;
  currentModelLabel: string;
  currentMonthlyCostUsd: number;
  alternativeMonthlyCostUsd: number;
  monthlyDifferenceUsd: number;
  percentageDifference: number;
  hasSavings: boolean;
  monthlySavingsUsd: number;
  officialSourceUrl: string;
  compatibilityNote: string;
  qualityCaveat: string;
}

export interface WorkloadCostAnalysis {
  workloadId: string;
  workloadName: string;
  providerId: string;
  providerLabel: string;
  modelId: string;
  modelLabel: string;
  status: "calculated" | "pricing_unavailable" | "not_applicable" | "invalid_input";
  pricingStatus: PricingStatus | "missing_catalog_entry";
  statusMessage: string;
  pricingRecord: ModelPricingRecord | null;
  baseline: BaselineCostResult | null;
  caching: CachingScenarioResult | null;
  batch: BatchScenarioResult | null;
  routing: RoutingScenarioResult | null;
  committedCapacity: CommittedCapacityScenarioResult | null;
  combinedOptimization: CombinedOptimizationResult | null;
  alternatives: AlternativeModelComparison[];
}

export interface PortfolioCostSummary {
  currency: "USD";
  workloads: WorkloadCostAnalysis[];
  calculatedCount: number;
  unavailableCount: number;
  invalidCount: number;
  hasPartialPricingWarning: boolean;
  totalMonthlyBaselineUsd: number | null;
  totalAnnualBaselineUsd: number | null;
  totalMonthlyInputUsd: number | null;
  totalMonthlyOutputUsd: number | null;
  totalMonthlyOptimizedUsd: number | null;
  totalAnnualOptimizedUsd: number | null;
  totalCombinedMonthlySavingsUsd: number | null;
  totalRoutingMonthlySavingsUsd: number | null;
  totalMeterlineExtraMonthlySavingsUsd: number | null;
  totalBestOpportunityMonthlySavingsUsd: number | null;
}

const ZERO = BigInt(0);
const TWELVE = BigInt(12);
const ONE_HUNDRED = BigInt(100);
const SCALE = BigInt(10) ** BigInt(12);

function validateWorkloadNumbers(
  workload: CostEngineWorkloadInput
): string | null {
  const checks: [string, number, { min: number; max?: number }][] = [
    ["monthlyRequests", workload.monthlyRequests, { min: 0 }],
    ["avgInputTokens", workload.avgInputTokens, { min: 0 }],
    ["avgOutputTokens", workload.avgOutputTokens, { min: 0 }],
    [
      "repeatedInputPrefixPct",
      workload.repeatedInputPrefixPct,
      { min: 0, max: 100 },
    ],
    ["batchableRequestsPct", workload.batchableRequestsPct, { min: 0, max: 100 }],
  ];

  for (const [label, value, bounds] of checks) {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      return `Invalid ${label}: value must be a finite number.`;
    }
    if (value < bounds.min) {
      return `Invalid ${label}: value cannot be negative.`;
    }
    if (bounds.max !== undefined && value > bounds.max) {
      return `Invalid ${label}: percentage must be between 0 and ${bounds.max}.`;
    }
  }

  return null;
}

function computeSavingsPctScaled(
  baselineScaled: bigint,
  savingsScaled: bigint
): number {
  if (baselineScaled <= ZERO) return 0;
  const pctScaled = divRoundHalfUp(
    savingsScaled * ONE_HUNDRED * SCALE,
    baselineScaled
  );
  return fromScaled(pctScaled, 4);
}

function isQualityCompatible(
  required: QualityRequirement,
  candidateTier: ModelPricingRecord["qualityTier"]
): boolean {
  if (required === "must_stay_frontier") {
    return candidateTier === "frontier";
  }
  if (required === "good_enough") {
    return candidateTier === "frontier" || candidateTier === "balanced";
  }
  return true;
}

export function compareWorkloadAgainstCandidate(
  workload: CostEngineWorkloadInput,
  currentPricing: ModelPricingRecord,
  candidatePricing: ModelPricingRecord,
  baselineMonthlyScaled: bigint,
  monthlyInputTokensScaled: bigint,
  monthlyOutputTokensScaled: bigint
): AlternativeModelComparison | null {
  if (
    candidatePricing.pricingStatus !== "verified" ||
    candidatePricing.inputPricePer1M === null ||
    candidatePricing.outputPricePer1M === null
  ) {
    return null;
  }

  const altInputScaled = computeTokenCostScaled(
    monthlyInputTokensScaled,
    candidatePricing.inputPricePer1M
  );
  const altOutputScaled = computeTokenCostScaled(
    monthlyOutputTokensScaled,
    candidatePricing.outputPricePer1M
  );
  const altTotalScaled = altInputScaled + altOutputScaled;

  const diffScaled = baselineMonthlyScaled - altTotalScaled;
  const hasSavings = diffScaled > ZERO;
  const savingsScaled = hasSavings ? diffScaled : ZERO;
  const pctDiff = computeSavingsPctScaled(baselineMonthlyScaled, diffScaled);

  const sameTier = candidatePricing.qualityTier === currentPricing.qualityTier;
  const compatibilityNote = sameTier
    ? `Same catalog tier (${candidatePricing.qualityTier}) supporting ${workload.taskType.replace("_", " ")}`
    : `${candidatePricing.qualityTier} tier candidate for ${workload.taskType.replace("_", " ")}`;

  const qualityCaveat =
    "Cheaper option requiring benchmark/prompt evaluation — quality equivalence is not guaranteed without testing.";

  return {
    providerId: candidatePricing.providerId,
    providerLabel: getProviderLabel(candidatePricing.providerId),
    modelId: candidatePricing.modelId,
    modelLabel: candidatePricing.displayName,
    currentModelLabel: currentPricing.displayName,
    currentMonthlyCostUsd: fromScaled(baselineMonthlyScaled),
    alternativeMonthlyCostUsd: fromScaled(altTotalScaled),
    monthlyDifferenceUsd: fromScaled(diffScaled),
    percentageDifference: pctDiff,
    hasSavings,
    monthlySavingsUsd: fromScaled(savingsScaled),
    officialSourceUrl: candidatePricing.officialSourceUrl,
    compatibilityNote,
    qualityCaveat,
  };
}

export function calculateWorkloadCost(
  workload: CostEngineWorkloadInput,
  catalog: readonly ModelPricingRecord[] = MODEL_PRICING_CATALOG
): WorkloadCostAnalysis {
  const providerLabel = getProviderLabel(workload.provider as ProviderId | "");
  const modelLabel = getModelLabel(
    workload.provider as ProviderId | "",
    workload.model
  );

  const validationError = validateWorkloadNumbers(workload);
  if (validationError) {
    return {
      workloadId: workload.id,
      workloadName: workload.name || "Untitled Workload",
      providerId: workload.provider,
      providerLabel,
      modelId: workload.model,
      modelLabel,
      status: "invalid_input",
      pricingStatus: "unknown",
      statusMessage: validationError,
      pricingRecord: null,
      baseline: null,
      caching: null,
      batch: null,
      routing: null,
      committedCapacity: null,
      combinedOptimization: null,
      alternatives: [],
    };
  }

  const pricing = getModelPricingRecord(
    workload.provider,
    workload.model,
    catalog
  );

  if (!pricing) {
    return {
      workloadId: workload.id,
      workloadName: workload.name || "Untitled Workload",
      providerId: workload.provider,
      providerLabel,
      modelId: workload.model,
      modelLabel,
      status: "pricing_unavailable",
      pricingStatus: "missing_catalog_entry",
      statusMessage:
        "Pricing unavailable: selected provider/model combination was not found in the verified catalog.",
      pricingRecord: null,
      baseline: null,
      caching: null,
      batch: null,
      routing: null,
      committedCapacity: null,
      combinedOptimization: null,
      alternatives: [],
    };
  }

  if (pricing.pricingStatus === "not_applicable") {
    return {
      workloadId: workload.id,
      workloadName: workload.name || "Untitled Workload",
      providerId: workload.provider,
      providerLabel,
      modelId: workload.model,
      modelLabel: pricing.displayName,
      status: "not_applicable",
      pricingStatus: "not_applicable",
      statusMessage:
        pricing.statusReason ??
        "API pricing is not applicable for self-hosted models; hosting infrastructure costs are excluded.",
      pricingRecord: pricing,
      baseline: null,
      caching: null,
      batch: null,
      routing: null,
      committedCapacity: null,
      combinedOptimization: null,
      alternatives: [],
    };
  }

  if (
    pricing.pricingStatus !== "verified" ||
    pricing.inputPricePer1M === null ||
    pricing.outputPricePer1M === null
  ) {
    return {
      workloadId: workload.id,
      workloadName: workload.name || "Untitled Workload",
      providerId: workload.provider,
      providerLabel,
      modelId: workload.model,
      modelLabel: pricing.displayName,
      status: "pricing_unavailable",
      pricingStatus: pricing.pricingStatus,
      statusMessage:
        pricing.statusReason ??
        "Pricing unavailable: verified official rates are not available for this model.",
      pricingRecord: pricing,
      baseline: null,
      caching: null,
      batch: null,
      routing: null,
      committedCapacity: null,
      combinedOptimization: null,
      alternatives: [],
    };
  }

  // Exact scaled token counts
  const monthlyRequestsScaled = toScaled(workload.monthlyRequests);
  const monthlyInputTokensScaled = divRoundHalfUp(
    monthlyRequestsScaled * toScaled(workload.avgInputTokens),
    SCALE
  );
  const monthlyOutputTokensScaled = divRoundHalfUp(
    monthlyRequestsScaled * toScaled(workload.avgOutputTokens),
    SCALE
  );

  // Phase 3: Baseline Cost
  const baselineInputCostScaled = computeTokenCostScaled(
    monthlyInputTokensScaled,
    pricing.inputPricePer1M
  );
  const baselineOutputCostScaled = computeTokenCostScaled(
    monthlyOutputTokensScaled,
    pricing.outputPricePer1M
  );
  const baselineMonthlyCostScaled =
    baselineInputCostScaled + baselineOutputCostScaled;
  const baselineAnnualCostScaled = baselineMonthlyCostScaled * TWELVE;

  const baseline: BaselineCostResult = {
    monthlyInputTokens: fromScaled(monthlyInputTokensScaled, 0),
    monthlyOutputTokens: fromScaled(monthlyOutputTokensScaled, 0),
    monthlyInputCostUsd: fromScaled(baselineInputCostScaled),
    monthlyOutputCostUsd: fromScaled(baselineOutputCostScaled),
    monthlyTotalCostUsd: fromScaled(baselineMonthlyCostScaled),
    annualTotalCostUsd: fromScaled(baselineAnnualCostScaled),
  };

  // Phase 4: Prompt Caching Scenario
  let caching: CachingScenarioResult;
  const [cachedInputTokensScaled, uncachedInputTokensScaled] =
    splitByPercentageScaled(
      monthlyInputTokensScaled,
      workload.repeatedInputPrefixPct
    );

  if (pricing.cachedInputPricePer1M !== null) {
    const cachedCostScaled = computeTokenCostScaled(
      cachedInputTokensScaled,
      pricing.cachedInputPricePer1M
    );
    const uncachedCostScaled = computeTokenCostScaled(
      uncachedInputTokensScaled,
      pricing.inputPricePer1M
    );
    const totalInputWithCacheScaled = cachedCostScaled + uncachedCostScaled;
    const totalWithCacheScaled =
      totalInputWithCacheScaled + baselineOutputCostScaled;
    const cacheSavingsScaled = baselineMonthlyCostScaled - totalWithCacheScaled;

    caching = {
      available: true,
      reason: pricing.cacheSupportNote,
      cachedInputTokens: fromScaled(cachedInputTokensScaled, 0),
      uncachedInputTokens: fromScaled(uncachedInputTokensScaled, 0),
      cachedInputCostUsd: fromScaled(cachedCostScaled),
      uncachedInputCostUsd: fromScaled(uncachedCostScaled),
      totalInputCostUsd: fromScaled(totalInputWithCacheScaled),
      outputCostUsd: fromScaled(baselineOutputCostScaled),
      monthlyTotalCostUsd: fromScaled(totalWithCacheScaled),
      monthlySavingsUsd: fromScaled(cacheSavingsScaled),
      savingsPercentage: computeSavingsPctScaled(
        baselineMonthlyCostScaled,
        cacheSavingsScaled
      ),
    };
  } else {
    caching = {
      available: false,
      reason: pricing.cacheSupportNote,
      cachedInputTokens: fromScaled(cachedInputTokensScaled, 0),
      uncachedInputTokens: fromScaled(uncachedInputTokensScaled, 0),
      cachedInputCostUsd: null,
      uncachedInputCostUsd: null,
      totalInputCostUsd: null,
      outputCostUsd: null,
      monthlyTotalCostUsd: null,
      monthlySavingsUsd: null,
      savingsPercentage: null,
    };
  }

  // Phase 5: Batch Processing Scenario (standalone vs baseline)
  let batch: BatchScenarioResult;
  const [batchInputTokensScaled, standardInputTokensScaled] =
    splitByPercentageScaled(
      monthlyInputTokensScaled,
      workload.batchableRequestsPct
    );
  const [batchOutputTokensScaled, standardOutputTokensScaled] =
    splitByPercentageScaled(
      monthlyOutputTokensScaled,
      workload.batchableRequestsPct
    );

  if (
    pricing.batchInputPricePer1M !== null &&
    pricing.batchOutputPricePer1M !== null
  ) {
    const batchInCostScaled = computeTokenCostScaled(
      batchInputTokensScaled,
      pricing.batchInputPricePer1M
    );
    const stdInCostScaled = computeTokenCostScaled(
      standardInputTokensScaled,
      pricing.inputPricePer1M
    );
    const batchOutCostScaled = computeTokenCostScaled(
      batchOutputTokensScaled,
      pricing.batchOutputPricePer1M
    );
    const stdOutCostScaled = computeTokenCostScaled(
      standardOutputTokensScaled,
      pricing.outputPricePer1M
    );
    const totalWithBatchScaled =
      batchInCostScaled + stdInCostScaled + batchOutCostScaled + stdOutCostScaled;
    const batchSavingsScaled = baselineMonthlyCostScaled - totalWithBatchScaled;

    batch = {
      available: true,
      reason: pricing.batchSupportNote,
      batchInputTokens: fromScaled(batchInputTokensScaled, 0),
      standardInputTokens: fromScaled(standardInputTokensScaled, 0),
      batchOutputTokens: fromScaled(batchOutputTokensScaled, 0),
      standardOutputTokens: fromScaled(standardOutputTokensScaled, 0),
      batchInputCostUsd: fromScaled(batchInCostScaled),
      standardInputCostUsd: fromScaled(stdInCostScaled),
      batchOutputCostUsd: fromScaled(batchOutCostScaled),
      standardOutputCostUsd: fromScaled(stdOutCostScaled),
      monthlyTotalCostUsd: fromScaled(totalWithBatchScaled),
      monthlySavingsUsd: fromScaled(batchSavingsScaled),
      savingsPercentage: computeSavingsPctScaled(
        baselineMonthlyCostScaled,
        batchSavingsScaled
      ),
    };
  } else {
    batch = {
      available: false,
      reason: pricing.batchSupportNote,
      batchInputTokens: fromScaled(batchInputTokensScaled, 0),
      standardInputTokens: fromScaled(standardInputTokensScaled, 0),
      batchOutputTokens: fromScaled(batchOutputTokensScaled, 0),
      standardOutputTokens: fromScaled(standardOutputTokensScaled, 0),
      batchInputCostUsd: null,
      standardInputCostUsd: null,
      batchOutputCostUsd: null,
      standardOutputCostUsd: null,
      monthlyTotalCostUsd: null,
      monthlySavingsUsd: null,
      savingsPercentage: null,
    };
  }

  // Phase 7: Combined Non-Double-Counting Pipeline
  // Step 1: Apply caching to repeated input prefixes (if supported).
  // Step 2: Apply batch rates only to remaining UN-CACHED input tokens and batchable output tokens.
  const canCache = pricing.cachedInputPricePer1M !== null;
  const canBatch =
    pricing.batchInputPricePer1M !== null &&
    pricing.batchOutputPricePer1M !== null;

  const effectiveCachedInputTokensScaled = canCache ? cachedInputTokensScaled : ZERO;
  const remainingUncachedInputTokensScaled =
    monthlyInputTokensScaled - effectiveCachedInputTokensScaled;

  const cachedStageInputCostScaled =
    canCache && pricing.cachedInputPricePer1M !== null
      ? computeTokenCostScaled(
          effectiveCachedInputTokensScaled,
          pricing.cachedInputPricePer1M
        )
      : ZERO;
  const afterCachingMonthlyScaled =
    cachedStageInputCostScaled +
    computeTokenCostScaled(
      remainingUncachedInputTokensScaled,
      pricing.inputPricePer1M
    ) +
    baselineOutputCostScaled;

  const [batchableRemainingInputScaled, stdRemainingInputScaled] =
    splitByPercentageScaled(
      remainingUncachedInputTokensScaled,
      workload.batchableRequestsPct
    );

  const finalInputCostScaled =
    cachedStageInputCostScaled +
    computeTokenCostScaled(
      batchableRemainingInputScaled,
      canBatch && pricing.batchInputPricePer1M !== null
        ? pricing.batchInputPricePer1M
        : pricing.inputPricePer1M
    ) +
    computeTokenCostScaled(stdRemainingInputScaled, pricing.inputPricePer1M);

  const finalOutputCostScaled =
    computeTokenCostScaled(
      batchOutputTokensScaled,
      canBatch && pricing.batchOutputPricePer1M !== null
        ? pricing.batchOutputPricePer1M
        : pricing.outputPricePer1M
    ) +
    computeTokenCostScaled(standardOutputTokensScaled, pricing.outputPricePer1M);

  const combinedFinalMonthlyScaled = finalInputCostScaled + finalOutputCostScaled;
  const cachingSavingsScaled =
    baselineMonthlyCostScaled - afterCachingMonthlyScaled;
  const incrementalBatchSavingsScaled =
    afterCachingMonthlyScaled - combinedFinalMonthlyScaled;
  const totalCombinedSavingsScaled =
    baselineMonthlyCostScaled - combinedFinalMonthlyScaled;

  const combinedOptimization: CombinedOptimizationResult = {
    applicable: totalCombinedSavingsScaled > ZERO,
    baselineMonthlyCostUsd: fromScaled(baselineMonthlyCostScaled),
    afterCachingMonthlyCostUsd: fromScaled(afterCachingMonthlyScaled),
    finalMonthlyCostUsd: fromScaled(combinedFinalMonthlyScaled),
    finalAnnualCostUsd: fromScaled(combinedFinalMonthlyScaled * TWELVE),
    cachingSavingsUsd: fromScaled(cachingSavingsScaled),
    incrementalBatchSavingsUsd: fromScaled(incrementalBatchSavingsScaled),
    totalMonthlySavingsUsd: fromScaled(totalCombinedSavingsScaled),
    totalAnnualSavingsUsd: fromScaled(totalCombinedSavingsScaled * TWELVE),
    totalSavingsPercentage: computeSavingsPctScaled(
      baselineMonthlyCostScaled,
      totalCombinedSavingsScaled
    ),
    explanation:
      "Ordered pipeline: (1) prompt caching applied to repeated input prefix tokens; (2) batch rates applied only to remaining uncached input tokens and batchable output tokens to prevent double-counting.",
  };

  // Phase 6: Alternative Model Comparison (evaluated independently against baseline)
  const alternatives: AlternativeModelComparison[] = catalog
    .filter(
      (candidate) =>
        (candidate.providerId !== pricing.providerId ||
          candidate.modelId !== pricing.modelId) &&
        candidate.availabilityStatus === "active" &&
        candidate.pricingStatus === "verified" &&
        candidate.supportedTaskTypes.includes(workload.taskType) &&
        isQualityCompatible(workload.qualityRequirement, candidate.qualityTier)
    )
    .map((candidate) =>
      compareWorkloadAgainstCandidate(
        workload,
        pricing,
        candidate,
        baselineMonthlyCostScaled,
        monthlyInputTokensScaled,
        monthlyOutputTokensScaled
      )
    )
    .filter(
      (comp): comp is AlternativeModelComparison =>
        comp !== null && comp.hasSavings
    )
    .sort((a, b) => b.monthlySavingsUsd - a.monthlySavingsUsd)
    .slice(0, 3);

  // Phase 8: Routing Lever (standalone vs baseline; states assumed split & rationale)
  let routing: RoutingScenarioResult;
  const routedSharePct =
    workload.qualityRequirement === "must_stay_frontier"
      ? 0
      : workload.qualityRequirement === "good_enough"
        ? 40
        : 60;
  const retainedSharePct = 100 - routedSharePct;

  if (routedSharePct === 0) {
    routing = {
      available: false,
      routedSharePct: 0,
      retainedSharePct: 100,
      targetProviderLabel: null,
      targetModelId: null,
      targetModelLabel: null,
      monthlyTotalCostUsd: null,
      monthlySavingsUsd: null,
      savingsPercentage: null,
      rationale:
        "Routing disabled because 'Must stay frontier' requires frontier fidelity on 100% of requests.",
    };
  } else {
    const routingCandidates = catalog
      .filter(
        (candidate) =>
          (candidate.providerId !== pricing.providerId ||
            candidate.modelId !== pricing.modelId) &&
          candidate.availabilityStatus === "active" &&
          candidate.pricingStatus === "verified" &&
          candidate.inputPricePer1M !== null &&
          candidate.outputPricePer1M !== null &&
          candidate.supportedTaskTypes.includes(workload.taskType) &&
          (candidate.qualityTier === "economy" ||
            candidate.qualityTier === "balanced")
      )
      .map((candidate) => ({
        candidate,
        fullCostScaled:
          computeTokenCostScaled(
            monthlyInputTokensScaled,
            candidate.inputPricePer1M!
          ) +
          computeTokenCostScaled(
            monthlyOutputTokensScaled,
            candidate.outputPricePer1M!
          ),
      }))
      .filter((entry) => entry.fullCostScaled < baselineMonthlyCostScaled)
      .sort((a, b) => (a.fullCostScaled < b.fullCostScaled ? -1 : 1));

    const bestTarget = routingCandidates[0];
    if (!bestTarget) {
      routing = {
        available: false,
        routedSharePct: 0,
        retainedSharePct: 100,
        targetProviderLabel: null,
        targetModelId: null,
        targetModelLabel: null,
        monthlyTotalCostUsd: null,
        monthlySavingsUsd: null,
        savingsPercentage: null,
        rationale:
          "No cheaper active small/balanced model is verified for this task type.",
      };
    } else {
      const [routedShareCostScaled] = splitByPercentageScaled(
        bestTarget.fullCostScaled,
        routedSharePct
      );
      const [, retainedShareCostScaled] = splitByPercentageScaled(
        baselineMonthlyCostScaled,
        routedSharePct
      );
      const totalRoutedMonthlyScaled =
        routedShareCostScaled + retainedShareCostScaled;
      const routingSavingsScaled =
        baselineMonthlyCostScaled - totalRoutedMonthlyScaled;

      routing = {
        available: routingSavingsScaled > ZERO,
        routedSharePct,
        retainedSharePct,
        targetProviderLabel: getProviderLabel(bestTarget.candidate.providerId),
        targetModelId: bestTarget.candidate.modelId,
        targetModelLabel: bestTarget.candidate.displayName,
        monthlyTotalCostUsd: fromScaled(totalRoutedMonthlyScaled),
        monthlySavingsUsd: fromScaled(routingSavingsScaled),
        savingsPercentage: computeSavingsPctScaled(
          baselineMonthlyCostScaled,
          routingSavingsScaled
        ),
        rationale:
          workload.qualityRequirement === "good_enough"
            ? `Assumes 40% routine queries route to ${bestTarget.candidate.displayName} while 60% remain on ${pricing.displayName} for complex edge cases.`
            : `Assumes 60% routine queries route to ${bestTarget.candidate.displayName} while 40% remain on ${pricing.displayName} for edge cases.`,
      };
    }
  }

  // Phase 9: Committed Capacity (Meterline flat 20% off remaining spend)
  const [listDiscountSavingsScaled, listAfterDiscountScaled] =
    splitByPercentageScaled(baselineMonthlyCostScaled, 20);
  const [extraOnCombinedSavingsScaled, finalWithMeterlineScaled] =
    splitByPercentageScaled(combinedFinalMonthlyScaled, 20);

  const committedCapacity: CommittedCapacityScenarioResult = {
    available: baselineMonthlyCostScaled > ZERO,
    discountPercentage: 20,
    listBaselineAfterDiscountUsd: fromScaled(listAfterDiscountScaled),
    standaloneMonthlySavingsUsd: fromScaled(listDiscountSavingsScaled),
    incrementalOnCombinedSavingsUsd: fromScaled(extraOnCombinedSavingsScaled),
    finalMonthlyWithCombinedAndMeterlineUsd: fromScaled(finalWithMeterlineScaled),
    finalAnnualWithCombinedAndMeterlineUsd: fromScaled(
      finalWithMeterlineScaled * TWELVE
    ),
    assumption:
      "Assumes a flat 20% Meterline committed-capacity discount off list rates, layered strictly on remaining spend after caching/batching to prevent double-counting.",
  };

  return {
    workloadId: workload.id,
    workloadName: workload.name || "Untitled Workload",
    providerId: workload.provider,
    providerLabel,
    modelId: workload.model,
    modelLabel: pricing.displayName,
    status: "calculated",
    pricingStatus: pricing.pricingStatus,
    statusMessage: "Calculated from verified official pricing.",
    pricingRecord: pricing,
    baseline,
    caching,
    batch,
    routing,
    committedCapacity,
    combinedOptimization,
    alternatives,
  };
}

export function calculatePortfolioCost(
  workloads: readonly CostEngineWorkloadInput[],
  catalog: readonly ModelPricingRecord[] = MODEL_PRICING_CATALOG
): PortfolioCostSummary {
  const analyses = workloads.map((w) => calculateWorkloadCost(w, catalog));

  const calculated = analyses.filter(
    (a) => a.status === "calculated" && a.baseline !== null
  );
  const unavailableCount = analyses.filter(
    (a) =>
      a.status === "pricing_unavailable" || a.status === "not_applicable"
  ).length;
  const invalidCount = analyses.filter((a) => a.status === "invalid_input").length;

  if (calculated.length === 0) {
    return {
      currency: "USD",
      workloads: analyses,
      calculatedCount: 0,
      unavailableCount,
      invalidCount,
      hasPartialPricingWarning: unavailableCount > 0 || invalidCount > 0,
      totalMonthlyBaselineUsd: null,
      totalAnnualBaselineUsd: null,
      totalMonthlyInputUsd: null,
      totalMonthlyOutputUsd: null,
      totalMonthlyOptimizedUsd: null,
      totalAnnualOptimizedUsd: null,
      totalCombinedMonthlySavingsUsd: null,
      totalRoutingMonthlySavingsUsd: null,
      totalMeterlineExtraMonthlySavingsUsd: null,
      totalBestOpportunityMonthlySavingsUsd: null,
    };
  }

  let monthlyBaselineScaled = ZERO;
  let monthlyInputScaled = ZERO;
  let monthlyOutputScaled = ZERO;
  let monthlyOptimizedScaled = ZERO;
  let routingSavingsTotalScaled = ZERO;
  let meterlineExtraTotalScaled = ZERO;
  let bestOpportunitySavingsScaled = ZERO;

  for (const item of calculated) {
    if (!item.baseline || !item.combinedOptimization) continue;
    monthlyBaselineScaled += toScaled(item.baseline.monthlyTotalCostUsd);
    monthlyInputScaled += toScaled(item.baseline.monthlyInputCostUsd);
    monthlyOutputScaled += toScaled(item.baseline.monthlyOutputCostUsd);
    monthlyOptimizedScaled += toScaled(
      item.combinedOptimization.finalMonthlyCostUsd
    );

    if (item.routing?.available && item.routing.monthlySavingsUsd !== null) {
      routingSavingsTotalScaled += toScaled(item.routing.monthlySavingsUsd);
    }
    if (item.committedCapacity?.available) {
      meterlineExtraTotalScaled += toScaled(
        item.committedCapacity.incrementalOnCombinedSavingsUsd
      );
    }

    // Best non-double-counted realistic opportunity per workload:
    // max(caching+batch+Meterline, top compatible model swap, routing)
    const combinedPlusMeterline =
      toScaled(item.combinedOptimization.totalMonthlySavingsUsd) +
      toScaled(item.committedCapacity?.incrementalOnCombinedSavingsUsd ?? 0);
    const routingSave = toScaled(item.routing?.monthlySavingsUsd ?? 0);
    const topAltSave = toScaled(item.alternatives[0]?.monthlySavingsUsd ?? 0);
    let bestLine = combinedPlusMeterline;
    if (routingSave > bestLine) bestLine = routingSave;
    if (topAltSave > bestLine) bestLine = topAltSave;
    bestOpportunitySavingsScaled += bestLine;
  }

  const combinedSavingsScaled = monthlyBaselineScaled - monthlyOptimizedScaled;

  return {
    currency: "USD",
    workloads: analyses,
    calculatedCount: calculated.length,
    unavailableCount,
    invalidCount,
    hasPartialPricingWarning: unavailableCount > 0 || invalidCount > 0,
    totalMonthlyBaselineUsd: fromScaled(monthlyBaselineScaled),
    totalAnnualBaselineUsd: fromScaled(monthlyBaselineScaled * TWELVE),
    totalMonthlyInputUsd: fromScaled(monthlyInputScaled),
    totalMonthlyOutputUsd: fromScaled(monthlyOutputScaled),
    totalMonthlyOptimizedUsd: fromScaled(monthlyOptimizedScaled),
    totalAnnualOptimizedUsd: fromScaled(monthlyOptimizedScaled * TWELVE),
    totalCombinedMonthlySavingsUsd: fromScaled(combinedSavingsScaled),
    totalRoutingMonthlySavingsUsd: fromScaled(routingSavingsTotalScaled),
    totalMeterlineExtraMonthlySavingsUsd: fromScaled(meterlineExtraTotalScaled),
    totalBestOpportunityMonthlySavingsUsd: fromScaled(bestOpportunitySavingsScaled),
  };
}
