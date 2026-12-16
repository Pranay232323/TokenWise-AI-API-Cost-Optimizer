import { ImageResponse } from "next/og";
import { calculatePortfolioCost } from "@/lib/calculator/cost-engine";
import { formatUsd } from "@/lib/calculator/precision";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPublicSharedReportByToken } from "@/lib/workspaces/service";

export const runtime = "nodejs";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

interface OpenGraphProps {
  params: Promise<{ token: string }>;
}

export default async function OpenGraphImage({ params }: OpenGraphProps) {
  const { token } = await params;

  let reportTitle = "TokenWise AI Cost Report";
  let baselineLabel = "Deterministic Estimate";
  let savingsLabel = "Verify Workloads";
  let workloadSummary = "LLM API Spend & Optimization Analysis";

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      try {
        const result = await getPublicSharedReportByToken(supabase, token);
        if (result.status === "valid") {
          reportTitle = result.reportTitle;
          const portfolio = calculatePortfolioCost(result.workloads);
          baselineLabel =
            portfolio.totalMonthlyBaselineUsd !== null
              ? `${formatUsd(portfolio.totalMonthlyBaselineUsd)} / mo`
              : "Partial Pricing";
          savingsLabel =
            portfolio.totalBestOpportunityMonthlySavingsUsd !== null
              ? `${formatUsd(portfolio.totalBestOpportunityMonthlySavingsUsd)} / mo`
              : "See Breakdown";
          workloadSummary = `${result.workloads.length} workload${
            result.workloads.length === 1 ? "" : "s"
          } · Catalog v${result.catalogVersion}`;
        } else {
          reportTitle =
            result.status === "revoked"
              ? "Shared Report Revoked"
              : result.status === "expired"
                ? "Shared Report Expired"
                : "Shared Report Unavailable";
          baselineLabel = "—";
          savingsLabel = "—";
        }
      } catch {
        // Retain fallback copy when lookup fails.
      }
    }
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          backgroundColor: "#f8fafc",
          color: "#0f172a",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                backgroundColor: "#0f766e",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "24px",
                fontWeight: 700,
              }}
            >
              T
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "26px", fontWeight: 700 }}>
                TokenWise
              </span>
              <span style={{ fontSize: "15px", color: "#475569" }}>
                Understand your AI spending. Optimize every token.
              </span>
            </div>
          </div>
          <div
            style={{
              padding: "8px 16px",
              borderRadius: "999px",
              backgroundColor: "#ccfbf1",
              color: "#115e59",
              fontSize: "16px",
              fontWeight: 600,
            }}
          >
            Read-Only Report
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div
            style={{
              fontSize: "46px",
              fontWeight: 800,
              lineHeight: 1.15,
              color: "#0f172a",
            }}
          >
            {reportTitle}
          </div>
          <div style={{ fontSize: "22px", color: "#475569" }}>
            {workloadSummary}
          </div>
        </div>

        <div style={{ display: "flex", gap: "28px" }}>
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              padding: "24px 28px",
              borderRadius: "16px",
              backgroundColor: "#ffffff",
              border: "2px solid #e2e8f0",
            }}
          >
            <span
              style={{
                fontSize: "16px",
                color: "#64748b",
                textTransform: "uppercase",
              }}
            >
              Estimated Monthly Spend
            </span>
            <span
              style={{
                marginTop: "8px",
                fontSize: "40px",
                fontWeight: 800,
                color: "#0f172a",
              }}
            >
              {baselineLabel}
            </span>
          </div>

          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              padding: "24px 28px",
              borderRadius: "16px",
              backgroundColor: "#f0fdfa",
              border: "2px solid #5eead4",
            }}
          >
            <span
              style={{
                fontSize: "16px",
                color: "#0f766e",
                textTransform: "uppercase",
                fontWeight: 700,
              }}
            >
              Potential Monthly Savings
            </span>
            <span
              style={{
                marginTop: "8px",
                fontSize: "40px",
                fontWeight: 800,
                color: "#0f766e",
              }}
            >
              {savingsLabel}
            </span>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
