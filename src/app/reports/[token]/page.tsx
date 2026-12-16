import type { Metadata } from "next";
import { PublicSharedReportView } from "@/components/reports/PublicSharedReportView";
import { calculatePortfolioCost } from "@/lib/calculator/cost-engine";
import { formatUsd } from "@/lib/calculator/precision";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPublicSharedReportByToken } from "@/lib/workspaces/service";
import type { PublicSharedReportResult } from "@/types/workspace";

export const dynamic = "force-dynamic";

interface SharedReportPageProps {
  params: Promise<{ token: string }>;
}

async function resolvePublicReport(token: string): Promise<{
  configured: boolean;
  result: PublicSharedReportResult;
}> {
  const configured = isSupabaseConfigured();
  if (!configured) {
    return { configured: false, result: { status: "not_found" } };
  }
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { configured: false, result: { status: "not_found" } };
  }
  try {
    const result = await getPublicSharedReportByToken(supabase, token);
    return { configured: true, result };
  } catch {
    return { configured: true, result: { status: "not_found" } };
  }
}

export async function generateMetadata({
  params,
}: SharedReportPageProps): Promise<Metadata> {
  const { token } = await params;
  const { result } = await resolvePublicReport(token);

  if (result.status !== "valid") {
    return {
      title: "TokenWise Shared AI Cost Report",
      description:
        "Deterministic LLM API spend analysis and optimization estimate.",
    };
  }

  const portfolio = calculatePortfolioCost(result.workloads);
  const spendText =
    portfolio.totalMonthlyBaselineUsd !== null
      ? `${formatUsd(portfolio.totalMonthlyBaselineUsd)}/mo baseline`
      : "Pricing partially unavailable";
  const savingsText =
    portfolio.totalBestOpportunityMonthlySavingsUsd !== null
      ? `up to ${formatUsd(portfolio.totalBestOpportunityMonthlySavingsUsd)}/mo potential savings`
      : "optimization review available";

  const title = `${result.reportTitle} — TokenWise Cost Report`;
  const description = `${result.workloads.length} LLM workloads (${spendText}; ${savingsText}). Read-only estimate via TokenWise.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function SharedReportPage({
  params,
}: SharedReportPageProps) {
  const { token } = await params;
  const { configured, result } = await resolvePublicReport(token);

  return <PublicSharedReportView configured={configured} result={result} />;
}
