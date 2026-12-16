import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { z } from "zod";
import { PRICING_CATALOG_METADATA } from "@/config/pricing-catalog";
import { calculatePortfolioCost } from "@/lib/calculator/cost-engine";
import { sendSharedReportEmail } from "@/lib/email/resend";
import {
  getClientIpFromHeaders,
  InMemoryIpRateLimiter,
} from "@/lib/security/rate-limiter";
import {
  generateShareToken,
  getShareTokenPrefix,
  hashShareToken,
} from "@/lib/security/share-tokens";
import { getSafeSiteOrigin, isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { workloadItemSchema } from "@/schemas/workload";

export const leadCaptureRateLimiter = new InMemoryIpRateLimiter({
  maxRequestsPerMinute: 10,
  maxRequestsPerHour: 30,
});

export const MONTHLY_SPEND_BANDS = [
  "under_500",
  "500_to_2000",
  "2000_to_10000",
  "over_10000",
] as const;

export const leadReportRequestSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(254),
  companyName: z.string().trim().max(120).optional().default(""),
  role: z.string().trim().max(120).optional().default(""),
  monthlySpendBand: z
    .enum(MONTHLY_SPEND_BANDS)
    .nullable()
    .optional()
    .default(null),
  reportTitle: z
    .string()
    .trim()
    .min(1)
    .max(140)
    .optional()
    .default("TokenWise AI Cost Optimization Report"),
  wantsPriceDropAlerts: z.boolean().optional().default(false),
  wantsMeterlineCall: z.boolean().optional().default(false),
  workloads: z
    .array(workloadItemSchema)
    .min(1, "Configure at least one valid workload before saving a report.")
    .max(50),
});

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export async function handleCreateLeadReport(
  request: Request,
  resolveSupabase: () => Promise<SupabaseClient | null> = createServerSupabaseClient
): Promise<NextResponse> {
  const ip = getClientIpFromHeaders(request.headers);
  const limit = leadCaptureRateLimiter.check(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMITED",
          message:
            "Too many report requests from this address. Please wait before trying again.",
        },
      },
      {
        status: 429,
        headers: {
          ...NO_STORE_HEADERS,
          "Retry-After": String(limit.retryAfterSeconds),
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_JSON",
          message: "Request body must be valid JSON.",
        },
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const parsed = leadReportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_LEAD_PAYLOAD",
          message:
            parsed.error.issues[0]?.message ?? "Check your form fields and try again.",
        },
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  if (
    !isSupabaseConfigured() &&
    resolveSupabase === createServerSupabaseClient
  ) {
    return NextResponse.json(
      {
        error: {
          code: "SUPABASE_NOT_CONFIGURED",
          message:
            "Supabase is not configured in this environment yet.",
        },
      },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  const supabase = await resolveSupabase();
  if (!supabase) {
    return NextResponse.json(
      {
        error: {
          code: "SUPABASE_NOT_CONFIGURED",
          message: "Unable to initialize backend client right now.",
        },
      },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  const data = parsed.data;
  const portfolio = calculatePortfolioCost(data.workloads);
  const rawToken = generateShareToken();
  const tokenHash = hashShareToken(rawToken);
  const tokenPrefix = getShareTokenPrefix(rawToken);

  const { error } = await supabase.rpc("create_lead_shared_report", {
    p_email: data.email,
    p_company_name: data.companyName || null,
    p_role: data.role || null,
    p_monthly_spend_band: data.monthlySpendBand,
    p_report_title: data.reportTitle,
    p_token_hash: tokenHash,
    p_token_prefix: tokenPrefix,
    p_workloads_snapshot: data.workloads,
    p_catalog_version: PRICING_CATALOG_METADATA.catalogVersion,
    p_catalog_verified_date: PRICING_CATALOG_METADATA.lastVerifiedDate,
    p_wants_price_drop_alerts: data.wantsPriceDropAlerts,
    p_wants_meterline_call: data.wantsMeterlineCall,
    p_estimated_monthly_baseline_usd: portfolio.totalMonthlyBaselineUsd,
    p_estimated_monthly_savings_usd: portfolio.totalBestOpportunityMonthlySavingsUsd,
  });

  if (error) {
    return NextResponse.json(
      {
        error: {
          code: "LEAD_REPORT_SAVE_FAILED",
          message:
            "Could not persist the report right now. Ensure migration 202612160002_lead_reports.sql has been applied in Supabase.",
        },
      },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }

  const origin = getSafeSiteOrigin(new URL(request.url).origin);
  const sharePath = `/reports/${rawToken}`;
  const fullReportUrl = `${origin}${sharePath}`;

  const emailResult = await sendSharedReportEmail({
    toEmail: data.email,
    reportTitle: data.reportTitle,
    reportUrl: fullReportUrl,
    monthlyBaselineUsd: portfolio.totalMonthlyBaselineUsd,
    monthlySavingsUsd: portfolio.totalBestOpportunityMonthlySavingsUsd,
    wantsMeterlineCall: data.wantsMeterlineCall,
    wantsPriceDropAlerts: data.wantsPriceDropAlerts,
  });

  return NextResponse.json(
    {
      sharePath,
      reportTitle: data.reportTitle,
      emailStatus: emailResult.status,
      estimatedMonthlyBaselineUsd: portfolio.totalMonthlyBaselineUsd,
      estimatedMonthlySavingsUsd: portfolio.totalBestOpportunityMonthlySavingsUsd,
    },
    { status: 201, headers: NO_STORE_HEADERS }
  );
}
