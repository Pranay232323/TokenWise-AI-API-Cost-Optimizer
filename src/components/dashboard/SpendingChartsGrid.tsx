"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatPercent, formatUsd } from "@/lib/calculator/precision";
import type {
  BillingPeriod,
  InputOutputSplitPoint,
  ProviderModelSpendPoint,
  WorkloadSpendChartPoint,
} from "@/lib/dashboard/transformers";

interface SpendingChartsGridProps {
  billingPeriod: BillingPeriod;
  workloadSpend: WorkloadSpendChartPoint[];
  inputOutputSplit: InputOutputSplitPoint[];
  providerModelSpend: ProviderModelSpendPoint[];
  unavailableCount: number;
}

const INPUT_OUTPUT_COLORS = {
  input: "#0F766E",
  output: "#0F172A",
} as const;

const PROVIDER_BAR_COLORS = [
  "#0F766E",
  "#0D9488",
  "#14B8A6",
  "#0F172A",
  "#334155",
  "#475569",
] as const;

function truncateLabel(value: string, maxLength = 18): string {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength - 1)}…`;
}

function ChartEmptyState({ message }: { message: string }) {
  return (
    <div className="flex h-[240px] items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center text-xs leading-relaxed text-slate-500">
      {message}
    </div>
  );
}

function WorkloadTooltip({
  active,
  payload,
  periodLabel,
}: {
  active?: boolean;
  payload?: { payload: WorkloadSpendChartPoint }[];
  periodLabel: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-md">
      <p className="font-semibold text-slate-900">{point.name}</p>
      <p className="text-[11px] text-slate-500">
        {point.providerLabel} · {point.modelLabel}
      </p>
      <p className="mt-1.5 font-mono font-semibold text-teal-800">
        {formatUsd(point.costUsd)} / {periodLabel} ({formatPercent(point.sharePct)})
      </p>
    </div>
  );
}

function SplitTooltip({
  active,
  payload,
  periodLabel,
}: {
  active?: boolean;
  payload?: { payload: InputOutputSplitPoint }[];
  periodLabel: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-md">
      <p className="font-semibold text-slate-900">{point.label}</p>
      <p className="mt-1 font-mono font-semibold text-teal-800">
        {formatUsd(point.costUsd)} / {periodLabel} ({formatPercent(point.sharePct)})
      </p>
    </div>
  );
}

function ProviderModelTooltip({
  active,
  payload,
  periodLabel,
}: {
  active?: boolean;
  payload?: { payload: ProviderModelSpendPoint }[];
  periodLabel: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-md">
      <p className="font-semibold text-slate-900">{point.label}</p>
      <p className="text-[11px] text-slate-500">
        {point.workloadCount} workload{point.workloadCount === 1 ? "" : "s"}
      </p>
      <p className="mt-1.5 font-mono font-semibold text-teal-800">
        {formatUsd(point.costUsd)} / {periodLabel} ({formatPercent(point.sharePct)})
      </p>
    </div>
  );
}

export function SpendingChartsGrid({
  billingPeriod,
  workloadSpend,
  inputOutputSplit,
  providerModelSpend,
  unavailableCount,
}: SpendingChartsGridProps) {
  const periodLabel = billingPeriod === "monthly" ? "mo" : "yr";
  const periodTitle = billingPeriod === "monthly" ? "Monthly" : "Annual";

  const hasPositiveWorkloadSpend = workloadSpend.some((w) => w.costUsd > 0);
  const hasPositiveProviderSpend = providerModelSpend.some((p) => p.costUsd > 0);

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {/* 1. Spending Distribution by Workload */}
      <Card className="border-slate-200 bg-white">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">
            {periodTitle} Spend by Workload
          </CardTitle>
          <CardDescription className="text-xs">
            Excludes {unavailableCount > 0 ? `${unavailableCount} unpriced` : "unpriced"}{" "}
            workloads rather than plotting $0.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!hasPositiveWorkloadSpend ? (
            <ChartEmptyState
              message={
                unavailableCount > 0
                  ? "No workloads with verified pricing and positive spend are available to chart."
                  : "Enter positive requests and tokens on a priced model to view workload spending distribution."
              }
            />
          ) : (
            <div
              className="h-[250px] w-full"
              role="img"
              aria-label="Bar chart of estimated spending by workload"
            >
              <ResponsiveContainer width="100%" height={240} minWidth={200} minHeight={180}>
                <BarChart
                  data={workloadSpend}
                  margin={{ top: 10, right: 12, left: 4, bottom: 28 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E2E8F0"
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "#475569" }}
                    tickFormatter={(val: string) => truncateLabel(val, 14)}
                    interval={0}
                    angle={workloadSpend.length > 3 ? -20 : 0}
                    textAnchor={workloadSpend.length > 3 ? "end" : "middle"}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#475569" }}
                    tickFormatter={(val: number) => `$${val}`}
                    width={52}
                  />
                  <Tooltip
                    content={<WorkloadTooltip periodLabel={periodLabel} />}
                  />
                  <Bar
                    dataKey="costUsd"
                    name={`${periodTitle} Cost`}
                    fill="#0F766E"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={48}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 2. Input vs Output Cost Breakdown */}
      <Card className="border-slate-200 bg-white">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">
            Input vs. Output Cost Breakdown
          </CardTitle>
          <CardDescription className="text-xs">
            Baseline token spend split from verified cost-engine outputs.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {inputOutputSplit.length === 0 ? (
            <ChartEmptyState message="Input vs. output breakdown appears once at least one priced workload has non-zero spend." />
          ) : (
            <div className="space-y-3">
              <div
                className="h-[190px] w-full"
                role="img"
                aria-label="Donut chart of input versus output token spending"
              >
                <ResponsiveContainer width="100%" height={190} minWidth={200} minHeight={180}>
                  <PieChart>
                    <Pie
                      data={inputOutputSplit}
                      dataKey="costUsd"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={76}
                      paddingAngle={2}
                    >
                      {inputOutputSplit.map((entry) => (
                        <Cell
                          key={entry.key}
                          fill={INPUT_OUTPUT_COLORS[entry.key]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      content={<SplitTooltip periodLabel={periodLabel} />}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs">
                {inputOutputSplit.map((entry) => (
                  <div
                    key={entry.key}
                    className="flex items-start gap-2 rounded-md bg-slate-50 p-2"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-1 h-2.5 w-2.5 shrink-0 rounded-sm"
                      style={{
                        backgroundColor: INPUT_OUTPUT_COLORS[entry.key],
                      }}
                    />
                    <div className="min-w-0">
                      <p className="font-medium text-slate-700">
                        {entry.label}
                      </p>
                      <p className="font-mono text-[11px] font-semibold text-slate-900">
                        {formatUsd(entry.costUsd)} ({formatPercent(entry.sharePct)})
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3. Provider & Model Spending Comparison */}
      <Card className="border-slate-200 bg-white">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">
            Provider &amp; Model Comparison
          </CardTitle>
          <CardDescription className="text-xs">
            Priced workloads grouped by provider/model. Spend does not imply
            model quality.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!hasPositiveProviderSpend ? (
            <ChartEmptyState message="No priced provider/model groups with positive spend to compare yet." />
          ) : (
            <div
              className="h-[250px] w-full"
              role="img"
              aria-label="Bar chart comparing spending by provider and model"
            >
              <ResponsiveContainer width="100%" height={240} minWidth={200} minHeight={180}>
                <BarChart
                  data={providerModelSpend}
                  layout="vertical"
                  margin={{ top: 8, right: 16, left: 8, bottom: 8 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={false}
                    stroke="#E2E8F0"
                  />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: "#475569" }}
                    tickFormatter={(val: number) => `$${val}`}
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={118}
                    tick={{ fontSize: 11, fill: "#334155" }}
                    tickFormatter={(val: string) => truncateLabel(val, 18)}
                  />
                  <Tooltip
                    content={
                      <ProviderModelTooltip periodLabel={periodLabel} />
                    }
                  />
                  <Bar
                    dataKey="costUsd"
                    name={`${periodTitle} Cost`}
                    radius={[0, 6, 6, 0]}
                    maxBarSize={32}
                  >
                    {providerModelSpend.map((entry, idx) => (
                      <Cell
                        key={entry.groupKey}
                        fill={
                          PROVIDER_BAR_COLORS[idx % PROVIDER_BAR_COLORS.length]
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
