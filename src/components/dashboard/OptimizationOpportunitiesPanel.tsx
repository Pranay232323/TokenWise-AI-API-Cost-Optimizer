"use client";

import {
  ArrowDownRight,
  Bell,
  Clock,
  Database,
  ExternalLink,
  GitBranch,
  Info,
  Percent,
  PhoneCall,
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
import { formatPercent, formatUsd } from "@/lib/calculator/precision";
import {
  scaleCostForPeriod,
  type BillingPeriod,
  type DashboardOverviewMetrics,
  type WorkloadOptimizationSummary,
} from "@/lib/dashboard/transformers";

interface OptimizationOpportunitiesPanelProps {
  metrics: DashboardOverviewMetrics;
  summaries: WorkloadOptimizationSummary[];
  billingPeriod: BillingPeriod;
  readOnly?: boolean;
}

export function OptimizationOpportunitiesPanel({
  metrics,
  summaries,
  billingPeriod,
  readOnly = false,
}: OptimizationOpportunitiesPanelProps) {
  const periodLabel = billingPeriod === "monthly" ? "mo" : "yr";

  const portfolioBaseline =
    billingPeriod === "monthly"
      ? metrics.totalMonthlyBaselineUsd
      : metrics.totalAnnualBaselineUsd;
  const portfolioOptimized =
    billingPeriod === "monthly"
      ? metrics.totalMonthlyOptimizedUsd
      : metrics.totalAnnualOptimizedUsd;
  const portfolioCombinedSavings =
    billingPeriod === "monthly"
      ? metrics.totalMonthlyCombinedSavingsUsd
      : metrics.totalAnnualCombinedSavingsUsd;

  return (
    <Card className="border-slate-200 bg-white">
      <CardHeader className="border-b border-slate-100 pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">
              Optimization Opportunities
            </CardTitle>
            <CardDescription className="mt-0.5">
              Individual caching, batching, and alternative-model scenarios are
              shown separately from the non-double-counted combined estimate.
            </CardDescription>
          </div>

          {portfolioOptimized !== null &&
            portfolioBaseline !== null &&
            portfolioCombinedSavings !== null && (
              <div className="rounded-lg border border-teal-200 bg-teal-50/70 px-3.5 py-2 text-xs">
                <span className="font-medium text-teal-900">
                  Combined Caching + Batching:{" "}
                </span>
                <span className="font-mono font-bold text-teal-950">
                  {formatUsd(portfolioOptimized)}/{periodLabel}
                </span>
                <span className="ml-1.5 font-mono text-teal-800">
                  (saves {formatUsd(portfolioCombinedSavings)}/{periodLabel})
                </span>
              </div>
            )}
        </div>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">
        {metrics.hasAnyPricedWorkloads &&
          metrics.totalBestOpportunityMonthlySavingsUsd !== null &&
          metrics.totalBestOpportunityMonthlySavingsUsd >= 1000 && (
            <div className="flex flex-col gap-3 rounded-xl border border-teal-300 bg-gradient-to-r from-teal-50 via-emerald-50/70 to-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-800">
                  <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>High-Savings Opportunity (Over $1,000/month)</span>
                </div>
                <p className="text-sm font-semibold text-slate-900">
                  Up to{" "}
                  <span className="font-mono text-teal-800">
                    {formatUsd(metrics.totalBestOpportunityMonthlySavingsUsd)}/mo
                  </span>{" "}
                  (
                  {formatUsd(
                    metrics.totalBestOpportunityAnnualSavingsUsd ?? 0
                  )}
                  /yr) in combined + Meterline savings detected.
                </p>
                <p className="text-xs text-slate-600">
                  Capture committed-use pricing (-20% off list) and automated
                  small-model routing with Meterline.
                </p>
              </div>
              {!readOnly && (
                <a
                  href="#lead-capture-card"
                  className="inline-flex shrink-0 items-center justify-center rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-teal-800"
                >
                  Save Report &amp; Request Meterline Call
                </a>
              )}
            </div>
          )}

        {metrics.hasAnyPricedWorkloads &&
          metrics.totalBestOpportunityMonthlySavingsUsd !== null &&
          metrics.totalBestOpportunityMonthlySavingsUsd < 50 && (
            <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-700">
                  <Bell className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                  <span>Already Well Optimized (Under $50/month)</span>
                </div>
                <p className="text-xs leading-relaxed text-slate-700">
                  Your current model choices and volume leave less than $50/month
                  in realistic optimization headroom (
                  {formatUsd(metrics.totalBestOpportunityMonthlySavingsUsd)}/mo
                  estimated). We won&apos;t invent artificial savings — sign up
                  below to get notified if providers cut prices for your stack.
                </p>
              </div>
              {!readOnly && (
                <a
                  href="#lead-capture-card"
                  className="inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100"
                >
                  Notify Me When Prices Drop
                </a>
              )}
            </div>
          )}

        {summaries.map((item) => {
          if (item.status !== "calculated" || item.baselineMonthlyCostUsd === null) {
            return (
              <div
                key={item.workloadId}
                className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 text-xs text-amber-950"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-slate-900">
                    {item.workloadName} ({item.providerLabel} · {item.modelLabel})
                  </p>
                  <Badge variant="amber">
                    {item.status === "not_applicable"
                      ? "API Pricing N/A (Self-Hosted)"
                      : "Pricing unavailable"}
                  </Badge>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed">
                  Optimization savings cannot be calculated because verified
                  pricing is unavailable. {item.statusMessage}
                </p>
              </div>
            );
          }

          const currentPeriodCost = scaleCostForPeriod(
            item.baselineMonthlyCostUsd,
            billingPeriod
          );

          const caching = item.caching;
          const batch = item.batch;
          const combined = item.combinedOptimization;

          return (
            <div
              key={item.workloadId}
              className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/30 p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">
                    {item.workloadName}
                  </h4>
                  <p className="text-xs text-slate-500">
                    {item.providerLabel} ·{" "}
                    <span className="font-mono">{item.modelLabel}</span> · Current
                    baseline:{" "}
                    <span className="font-mono font-semibold text-slate-800">
                      {formatUsd(currentPeriodCost)}/{periodLabel}
                    </span>
                  </p>
                </div>
                <Badge variant="outline">
                  Evaluated from Day 3 cost engine
                </Badge>
              </div>

              {/* Individual Opportunities + Combined Scenario */}
              <div className="grid gap-3 md:grid-cols-3">
                {/* 1. Prompt Caching (Standalone) */}
                <div className="rounded-lg border border-slate-200 bg-white p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-semibold text-slate-900">
                      <Database
                        className="h-3.5 w-3.5 text-teal-700"
                        aria-hidden="true"
                      />
                      Prompt Caching (Standalone)
                    </span>
                    <Badge
                      variant={caching?.available ? "default" : "secondary"}
                      className="text-[10px]"
                    >
                      {caching?.available ? "Eligible" : "Unavailable"}
                    </Badge>
                  </div>

                  {caching?.available &&
                  caching.monthlyTotalCostUsd !== null &&
                  caching.monthlySavingsUsd !== null ? (
                    <div className="mt-2.5 space-y-1 font-mono text-[11px]">
                      <p className="text-slate-600">
                        Current: {formatUsd(currentPeriodCost)}/{periodLabel}
                      </p>
                      <p className="font-semibold text-slate-900">
                        Optimized:{" "}
                        {formatUsd(
                          scaleCostForPeriod(
                            caching.monthlyTotalCostUsd,
                            billingPeriod
                          )
                        )}
                        /{periodLabel}
                      </p>
                      <p className="font-semibold text-teal-700">
                        Savings:{" "}
                        {formatUsd(
                          scaleCostForPeriod(
                            caching.monthlySavingsUsd,
                            billingPeriod
                          )
                        )}{" "}
                        ({formatPercent(caching.savingsPercentage ?? 0)})
                      </p>
                      <p className="pt-1 font-sans text-[11px] text-slate-500">
                        Cached input:{" "}
                        {formatUsd(
                          scaleCostForPeriod(
                            caching.cachedInputCostUsd ?? 0,
                            billingPeriod
                          )
                        )}{" "}
                        · Uncached:{" "}
                        {formatUsd(
                          scaleCostForPeriod(
                            caching.uncachedInputCostUsd ?? 0,
                            billingPeriod
                          )
                        )}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-2 text-[11px] text-slate-500">
                      Not available for this workload/model.
                    </p>
                  )}

                  {caching?.reason && (
                    <p className="mt-2 text-[11px] leading-snug text-slate-500">
                      {caching.reason}
                    </p>
                  )}
                </div>

                {/* 2. Batch Processing (Standalone) */}
                <div className="rounded-lg border border-slate-200 bg-white p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-semibold text-slate-900">
                      <Clock
                        className="h-3.5 w-3.5 text-teal-700"
                        aria-hidden="true"
                      />
                      Batch Processing (Standalone)
                    </span>
                    <Badge
                      variant={batch?.available ? "default" : "secondary"}
                      className="text-[10px]"
                    >
                      {batch?.available ? "Eligible" : "Unavailable"}
                    </Badge>
                  </div>

                  {batch?.available &&
                  batch.monthlyTotalCostUsd !== null &&
                  batch.monthlySavingsUsd !== null ? (
                    <div className="mt-2.5 space-y-1 font-mono text-[11px]">
                      <p className="text-slate-600">
                        Current: {formatUsd(currentPeriodCost)}/{periodLabel}
                      </p>
                      <p className="font-semibold text-slate-900">
                        Optimized:{" "}
                        {formatUsd(
                          scaleCostForPeriod(
                            batch.monthlyTotalCostUsd,
                            billingPeriod
                          )
                        )}
                        /{periodLabel}
                      </p>
                      <p className="font-semibold text-teal-700">
                        Savings:{" "}
                        {formatUsd(
                          scaleCostForPeriod(
                            batch.monthlySavingsUsd,
                            billingPeriod
                          )
                        )}{" "}
                        ({formatPercent(batch.savingsPercentage ?? 0)})
                      </p>
                    </div>
                  ) : (
                    <p className="mt-2 text-[11px] text-slate-500">
                      Not available for this workload/model.
                    </p>
                  )}

                  {batch?.reason && (
                    <p className="mt-2 text-[11px] leading-snug text-slate-500">
                      {batch.reason}
                    </p>
                  )}
                </div>

                {/* 3. Combined Non-Double-Counted Scenario */}
                <div className="rounded-lg border border-teal-200 bg-teal-50/50 p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-semibold text-teal-950">
                      <Sparkles
                        className="h-3.5 w-3.5 text-teal-700"
                        aria-hidden="true"
                      />
                      Combined Scenario
                    </span>
                    <Badge variant="default" className="text-[10px]">
                      No Double-Counting
                    </Badge>
                  </div>

                  {combined ? (
                    <div className="mt-2.5 space-y-1 font-mono text-[11px]">
                      <p className="text-teal-900/80">
                        Current: {formatUsd(currentPeriodCost)}/{periodLabel}
                      </p>
                      <p className="font-semibold text-teal-950">
                        Optimized:{" "}
                        {formatUsd(
                          scaleCostForPeriod(
                            combined.finalMonthlyCostUsd,
                            billingPeriod
                          )
                        )}
                        /{periodLabel}
                      </p>
                      <p className="font-semibold text-teal-800">
                        Combined Savings:{" "}
                        {formatUsd(
                          scaleCostForPeriod(
                            combined.totalMonthlySavingsUsd,
                            billingPeriod
                          )
                        )}{" "}
                        ({formatPercent(combined.totalSavingsPercentage)})
                      </p>
                      <p className="pt-1 font-sans text-[11px] leading-snug text-teal-900/90">
                        {combined.explanation}
                      </p>
                    </div>
                  ) : null}
                </div>
              </div>

              {/* 4. Routing + 5. Committed Capacity (Meterline 20%) */}
              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-white p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-semibold text-slate-900">
                      <GitBranch
                        className="h-3.5 w-3.5 text-teal-700"
                        aria-hidden="true"
                      />
                      Smart Model Routing (Standalone)
                    </span>
                    <Badge
                      variant={item.routing?.available ? "default" : "secondary"}
                      className="text-[10px]"
                    >
                      {item.routing?.available
                        ? `${item.routing.routedSharePct}/${item.routing.retainedSharePct} Split`
                        : "Not Applied"}
                    </Badge>
                  </div>

                  {item.routing?.available &&
                  item.routing.monthlyTotalCostUsd !== null &&
                  item.routing.monthlySavingsUsd !== null ? (
                    <div className="mt-2.5 space-y-1 font-mono text-[11px]">
                      <p className="text-slate-600">
                        Target: {item.routing.targetProviderLabel} ·{" "}
                        {item.routing.targetModelLabel}
                      </p>
                      <p className="font-semibold text-slate-900">
                        With Routing:{" "}
                        {formatUsd(
                          scaleCostForPeriod(
                            item.routing.monthlyTotalCostUsd,
                            billingPeriod
                          )
                        )}
                        /{periodLabel}
                      </p>
                      <p className="font-semibold text-teal-700">
                        Routing Savings:{" "}
                        {formatUsd(
                          scaleCostForPeriod(
                            item.routing.monthlySavingsUsd,
                            billingPeriod
                          )
                        )}{" "}
                        ({formatPercent(item.routing.savingsPercentage ?? 0)})
                      </p>
                    </div>
                  ) : null}
                  {item.routing?.rationale && (
                    <p className="mt-2 text-[11px] leading-snug text-slate-500">
                      {item.routing.rationale}
                    </p>
                  )}
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-semibold text-slate-900">
                      <Percent
                        className="h-3.5 w-3.5 text-teal-700"
                        aria-hidden="true"
                      />
                      Meterline Committed Capacity (-20%)
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                      20% Off List
                    </Badge>
                  </div>

                  {item.committedCapacity?.available ? (
                    <div className="mt-2.5 space-y-1 font-mono text-[11px]">
                      <p className="text-slate-600">
                        Standalone vs. list:{" "}
                        {formatUsd(
                          scaleCostForPeriod(
                            item.committedCapacity.listBaselineAfterDiscountUsd,
                            billingPeriod
                          )
                        )}
                        /{periodLabel} (saves{" "}
                        {formatUsd(
                          scaleCostForPeriod(
                            item.committedCapacity.standaloneMonthlySavingsUsd,
                            billingPeriod
                          )
                        )}
                        )
                      </p>
                      <p className="font-semibold text-slate-900">
                        After Caching + Batching + Meterline:{" "}
                        {formatUsd(
                          scaleCostForPeriod(
                            item.committedCapacity
                              .finalMonthlyWithCombinedAndMeterlineUsd,
                            billingPeriod
                          )
                        )}
                        /{periodLabel}
                      </p>
                      <p className="font-semibold text-teal-700">
                        Adds on top: +
                        {formatUsd(
                          scaleCostForPeriod(
                            item.committedCapacity
                              .incrementalOnCombinedSavingsUsd,
                            billingPeriod
                          )
                        )}
                        /{periodLabel}
                      </p>
                      <p className="pt-1 font-sans text-[11px] leading-snug text-slate-500">
                        {item.committedCapacity.assumption}
                      </p>
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Alternative Model Comparisons (Separate Scenario) */}
              {item.alternatives.length > 0 ? (
                <div className="space-y-2 border-t border-slate-200/80 pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-900">
                      Alternative Model Comparisons (Top {item.alternatives.length}{" "}
                      Compatible Options — Separate Scenario vs. Baseline)
                    </p>
                    <span className="text-[11px] text-slate-500">
                      Not added to caching/batching savings above
                    </span>
                  </div>

                  <div className="grid gap-2.5 md:grid-cols-3">
                    {item.alternatives.map((alt) => (
                      <div
                        key={`${alt.providerId}:${alt.modelId}`}
                        className="rounded-lg border border-slate-200 bg-white p-3 text-xs"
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
                          <Badge
                            variant="default"
                            className="shrink-0 text-[10px]"
                          >
                            <ArrowDownRight
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                            {formatPercent(alt.percentageDifference)}
                          </Badge>
                        </div>

                        <div className="mt-2 space-y-0.5 font-mono text-[11px] text-slate-700">
                          <p>
                            Current ({alt.currentModelLabel}):{" "}
                            {formatUsd(
                              scaleCostForPeriod(
                                alt.currentMonthlyCostUsd,
                                billingPeriod
                              )
                            )}
                            /{periodLabel}
                          </p>
                          <p className="font-semibold text-slate-900">
                            Alternative:{" "}
                            {formatUsd(
                              scaleCostForPeriod(
                                alt.alternativeMonthlyCostUsd,
                                billingPeriod
                              )
                            )}
                            /{periodLabel}
                          </p>
                          <p className="font-semibold text-teal-700">
                            Est. difference: -
                            {formatUsd(
                              scaleCostForPeriod(
                                alt.monthlySavingsUsd,
                                billingPeriod
                              )
                            )}
                            /{periodLabel}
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
                            <span>Official pricing source</span>
                            <ExternalLink
                              className="h-2.5 w-2.5"
                              aria-hidden="true"
                            />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="border-t border-slate-200/80 pt-3 text-[11px] text-slate-500">
                  No cheaper active, verified alternative models match this
                  workload&apos;s task type and quality requirement.
                </p>
              )}
            </div>
          );
        })}

        {/* Preserved Day 3 Pricing Assumptions & Limitations */}
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-xs text-slate-600">
          <div className="flex items-center gap-1.5 font-semibold text-slate-800">
            <Info className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            <span>Pricing Assumptions &amp; Limitations</span>
          </div>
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
              conservatively use peak rates rather than automatically detecting
              peak vs. off-peak UTC periods.
            </li>
            <li>
              <strong>Mistral regional surcharges excluded:</strong> Mistral
              estimates reflect global endpoint base rates; regional US/EU (+10%)
              surcharges are not silently included.
            </li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
