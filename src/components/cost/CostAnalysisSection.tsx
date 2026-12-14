"use client";

import {
  AlertTriangle,
  ArrowDownRight,
  Calculator,
  Clock,
  Database,
  DollarSign,
  ExternalLink,
  Info,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PRICING_CATALOG_METADATA } from "@/config/pricing-catalog";
import {
  calculatePortfolioCost,
  type CostEngineWorkloadInput,
  type WorkloadCostAnalysis,
} from "@/lib/calculator/cost-engine";
import { formatPercent, formatUsd } from "@/lib/calculator/precision";
import { formatCompactNumber } from "@/lib/utils";
import { workloadItemSchema } from "@/schemas/workload";
import type { WorkloadInput } from "@/types/workload";

interface CostAnalysisSectionProps {
  workloads: WorkloadInput[];
}

function toValidCostInput(
  item: WorkloadInput
): CostEngineWorkloadInput | null {
  const parsed = workloadItemSchema.safeParse(item);
  if (!parsed.success) return null;
  return parsed.data;
}

function WorkloadCostCard({ analysis }: { analysis: WorkloadCostAnalysis }) {
  const pricing = analysis.pricingRecord;

  if (analysis.status !== "calculated" || !analysis.baseline) {
    const isSelfHosted = analysis.status === "not_applicable";
    return (
      <Card className="border-amber-200 bg-amber-50/40">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">{analysis.workloadName}</CardTitle>
              <CardDescription className="mt-0.5">
                {analysis.providerLabel} · {analysis.modelLabel}
              </CardDescription>
            </div>
            <Badge variant="amber">
              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
              <span>
                {isSelfHosted
                  ? "API Pricing N/A (Self-Hosted)"
                  : "Pricing unavailable"}
              </span>
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 text-xs leading-relaxed text-amber-950">
          <p>{analysis.statusMessage}</p>
          {pricing?.officialSourceUrl && (
            <a
              href={pricing.officialSourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-teal-800 hover:underline"
            >
              <span>Check official provider pricing</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          )}
        </CardContent>
      </Card>
    );
  }

  const { baseline, caching, batch, combinedOptimization, alternatives } =
    analysis;

  return (
    <Card className="border-slate-200 bg-white">
      <CardHeader className="border-b border-slate-100 pb-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-base">{analysis.workloadName}</CardTitle>
              <Badge variant="default">Verified Pricing</Badge>
            </div>
            <CardDescription className="mt-1">
              {analysis.providerLabel} ·{" "}
              <span className="font-mono text-xs text-slate-700">
                {analysis.modelId}
              </span>{" "}
              · {formatCompactNumber(baseline.monthlyInputTokens)} input /{" "}
              {formatCompactNumber(baseline.monthlyOutputTokens)} output tokens/mo
            </CardDescription>
          </div>

          <div className="text-left sm:text-right">
            <p className="font-mono text-xl font-bold text-slate-900">
              {formatUsd(baseline.monthlyTotalCostUsd)}
              <span className="text-xs font-normal text-slate-500">/mo</span>
            </p>
            <p className="font-mono text-xs text-slate-500">
              {formatUsd(baseline.annualTotalCostUsd)}/yr baseline
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">
        {/* Baseline Input vs Output */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
              Input Cost (Standard)
            </p>
            <p className="mt-1 font-mono text-base font-semibold text-slate-900">
              {formatUsd(baseline.monthlyInputCostUsd)}
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-slate-500">
              {pricing?.inputPricePer1M !== null && pricing
                ? `$${pricing.inputPricePer1M}/1M tokens`
                : "—"}
            </p>
          </div>

          <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
              Output Cost (Standard)
            </p>
            <p className="mt-1 font-mono text-base font-semibold text-slate-900">
              {formatUsd(baseline.monthlyOutputCostUsd)}
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-slate-500">
              {pricing?.outputPricePer1M !== null && pricing
                ? `$${pricing.outputPricePer1M}/1M tokens`
                : "—"}
            </p>
          </div>

          {/* Prompt Caching */}
          <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
            <div className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-slate-500">
              <Database className="h-3 w-3 text-teal-700" aria-hidden="true" />
              <span>Prompt Caching</span>
            </div>
            {caching?.available && caching.monthlyTotalCostUsd !== null ? (
              <>
                <p className="mt-1 font-mono text-base font-semibold text-slate-900">
                  {formatUsd(caching.monthlyTotalCostUsd)}
                </p>
                <p className="mt-0.5 text-[11px] text-teal-700 font-medium">
                  Saves {formatUsd(caching.monthlySavingsUsd ?? 0)} (
                  {formatPercent(caching.savingsPercentage ?? 0)}) · Cached:{" "}
                  {formatUsd(caching.cachedInputCostUsd ?? 0)} / Uncached:{" "}
                  {formatUsd(caching.uncachedInputCostUsd ?? 0)}
                </p>
                <p className="mt-1 text-[10px] leading-snug text-slate-500">
                  {caching.reason}
                </p>
              </>
            ) : (
              <>
                <p className="mt-1 text-xs font-semibold text-slate-700">
                  Unavailable
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {caching?.reason}
                </p>
              </>
            )}
          </div>

          {/* Batch Processing */}
          <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
            <div className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-slate-500">
              <Clock className="h-3 w-3 text-teal-700" aria-hidden="true" />
              <span>Batch Processing</span>
            </div>
            {batch?.available && batch.monthlyTotalCostUsd !== null ? (
              <>
                <p className="mt-1 font-mono text-base font-semibold text-slate-900">
                  {formatUsd(batch.monthlyTotalCostUsd)}
                </p>
                <p className="mt-0.5 text-[11px] text-teal-700 font-medium">
                  Saves {formatUsd(batch.monthlySavingsUsd ?? 0)} (
                  {formatPercent(batch.savingsPercentage ?? 0)}) standalone
                </p>
              </>
            ) : (
              <>
                <p className="mt-1 text-xs font-semibold text-slate-700">
                  Unavailable
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {batch?.reason}
                </p>
              </>
            )}
          </div>
        </div>

        {/* Combined Non-Double-Counted Optimization */}
        {combinedOptimization && combinedOptimization.applicable && (
          <div className="rounded-lg border border-teal-200 bg-teal-50/50 p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-semibold text-teal-950">
                <Sparkles className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                <span>
                  Combined Caching + Batching Estimate (No Double-Counting)
                </span>
              </div>
              <span className="font-mono font-semibold text-teal-900">
                {formatUsd(combinedOptimization.finalMonthlyCostUsd)}/mo (saves{" "}
                {formatUsd(combinedOptimization.totalMonthlySavingsUsd)}/mo ·{" "}
                {formatPercent(combinedOptimization.totalSavingsPercentage)})
              </span>
            </div>
            <p className="mt-1 text-[11px] text-teal-900/90">
              Step 1 Caching saves{" "}
              <span className="font-mono font-medium">
                {formatUsd(combinedOptimization.cachingSavingsUsd)}
              </span>
              ; Step 2 Batch on remaining uncached input &amp; batchable output saves{" "}
              <span className="font-mono font-medium">
                {formatUsd(combinedOptimization.incrementalBatchSavingsUsd)}
              </span>
              . {combinedOptimization.explanation}
            </p>
          </div>
        )}

        {/* Tiered / Source Verification Metadata */}
        {pricing && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>
              Verified {pricing.lastVerifiedDate} ·{" "}
              {pricing.tieredPricingNote ??
                "Standard published per-1M token pricing."}
            </span>
            {pricing.officialSourceUrl && (
              <a
                href={pricing.officialSourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-teal-700 hover:underline"
              >
                <span>Official pricing source</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>
        )}

        {/* Independent Alternative Model Comparison */}
        {alternatives.length > 0 && (
          <div className="space-y-2.5 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-900">
                Alternative Model Scenarios (Evaluated Separately vs Baseline)
              </p>
              <span className="text-[11px] text-slate-500">
                Not summed with caching/batching savings above
              </span>
            </div>

            <div className="grid gap-2.5 md:grid-cols-3">
              {alternatives.map((alt) => (
                <div
                  key={`${alt.providerId}:${alt.modelId}`}
                  className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {alt.modelLabel}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {alt.providerLabel}
                      </p>
                    </div>
                    <Badge variant="default" className="shrink-0 text-[10px]">
                      <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
                      {formatPercent(alt.percentageDifference)}
                    </Badge>
                  </div>

                  <div className="mt-2.5 space-y-0.5 font-mono text-[11px] text-slate-700">
                    <p>
                      Current ({alt.currentModelLabel}):{" "}
                      {formatUsd(alt.currentMonthlyCostUsd)}/mo
                    </p>
                    <p className="font-semibold text-slate-900">
                      Alternative: {formatUsd(alt.alternativeMonthlyCostUsd)}/mo
                    </p>
                    <p className="text-teal-700 font-semibold">
                      Est. difference: -{formatUsd(alt.monthlySavingsUsd)}/mo
                    </p>
                  </div>

                  <p className="mt-2 text-[11px] leading-snug text-slate-500">
                    {alt.compatibilityNote}. {alt.qualityCaveat}
                  </p>
                  {alt.officialSourceUrl && (
                    <a
                      href={alt.officialSourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:underline"
                    >
                      <span>Pricing source</span>
                      <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function CostAnalysisSection({ workloads }: CostAnalysisSectionProps) {
  const validInputs = workloads
    .map(toValidCostInput)
    .filter((item): item is CostEngineWorkloadInput => item !== null);

  if (validInputs.length === 0) {
    return (
      <Card className="border-slate-200 bg-white">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-teal-700" aria-hidden="true" />
            <CardTitle className="text-base">
              Estimated API Spend &amp; Cost Breakdown (USD)
            </CardTitle>
          </div>
          <CardDescription>
            Complete at least one valid workload entry above (or load example
            workloads) to see deterministic baseline costs, caching/batching
            scenarios, and model alternatives.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const portfolio = calculatePortfolioCost(validInputs);

  return (
    <div aria-label="Cost analysis summary" className="space-y-4">
      <Card className="border-slate-200 bg-white">
        <CardHeader className="border-b border-slate-100 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-teal-700" aria-hidden="true" />
              <div>
                <CardTitle className="text-base">
                  Estimated API Cost Summary (USD)
                </CardTitle>
                <CardDescription className="mt-0.5">
                  Deterministic calculation using catalog v
                  {PRICING_CATALOG_METADATA.catalogVersion} (verified{" "}
                  {PRICING_CATALOG_METADATA.lastVerifiedDate})
                </CardDescription>
              </div>
            </div>
            <Badge variant="outline">Currency: USD</Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 pt-5">
          {portfolio.hasPartialPricingWarning && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950"
            >
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <span>
                {portfolio.unavailableCount} workload
                {portfolio.unavailableCount === 1 ? " has" : "s have"}{" "}
                unavailable, unknown, or self-hosted pricing and{" "}
                {portfolio.unavailableCount === 1 ? "is" : "are"} excluded from
                the combined dollar totals below rather than assumed to cost $0.
              </span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
              <p className="text-xs font-medium text-slate-500">
                Est. Monthly Baseline
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-slate-900">
                {portfolio.totalMonthlyBaselineUsd !== null
                  ? formatUsd(portfolio.totalMonthlyBaselineUsd)
                  : "Pricing unavailable"}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {portfolio.calculatedCount} priced workload
                {portfolio.calculatedCount === 1 ? "" : "s"}
              </p>
            </div>

            <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
              <p className="text-xs font-medium text-slate-500">
                Est. Annual Baseline
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-slate-900">
                {portfolio.totalAnnualBaselineUsd !== null
                  ? formatUsd(portfolio.totalAnnualBaselineUsd)
                  : "Pricing unavailable"}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                12-month run rate
              </p>
            </div>

            <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
              <p className="text-xs font-medium text-slate-500">
                Input vs Output Split
              </p>
              <p className="mt-1 font-mono text-sm font-semibold text-slate-900">
                {portfolio.totalMonthlyInputUsd !== null &&
                portfolio.totalMonthlyOutputUsd !== null
                  ? `${formatUsd(portfolio.totalMonthlyInputUsd)} in / ${formatUsd(portfolio.totalMonthlyOutputUsd)} out`
                  : "—"}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Monthly standard token breakdown
              </p>
            </div>

            <div className="rounded-lg border border-teal-200/80 bg-teal-50/50 p-3.5">
              <p className="text-xs font-medium text-teal-900">
                After Caching + Batching
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-teal-900">
                {portfolio.totalMonthlyOptimizedUsd !== null
                  ? formatUsd(portfolio.totalMonthlyOptimizedUsd)
                  : "—"}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-teal-800">
                {portfolio.totalCombinedMonthlySavingsUsd !== null
                  ? `Saves ${formatUsd(portfolio.totalCombinedMonthlySavingsUsd)}/mo`
                  : "No verified optimization delta"}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-xs text-slate-600">
            <p className="font-semibold text-slate-800">
              Pricing Assumptions &amp; Limitations
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11px] leading-relaxed">
              <li>
                <strong>Cache-write fees excluded:</strong> Prompt caching
                estimates model cache-read rates only; provider cache-write
                surcharges (such as Anthropic 5-minute/1-hour TTL writes) are
                excluded where not modeled.
              </li>
              <li>
                <strong>Gemini cache storage excluded:</strong> Google Gemini
                hourly context-cache storage fees are excluded from token-only
                estimates.
              </li>
              <li>
                <strong>DeepSeek peak pricing used:</strong> DeepSeek estimates
                conservatively use peak rates rather than automatically
                detecting peak vs. off-peak UTC periods.
              </li>
              <li>
                <strong>Mistral regional surcharges excluded:</strong> Mistral
                estimates reflect global endpoint base rates; regional US/EU
                (+10%) surcharges are not silently included.
              </li>
            </ul>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {portfolio.workloads.map((analysis) => (
          <WorkloadCostCard key={analysis.workloadId} analysis={analysis} />
        ))}
      </div>
    </div>
  );
}
