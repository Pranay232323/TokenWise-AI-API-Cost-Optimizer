import type { SupabaseClient, User } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it } from "vitest";
import { calculateWorkloadCost } from "@/lib/calculator/cost-engine";
import {
  handleCreateLeadReport,
  leadCaptureRateLimiter,
} from "@/lib/leads/service";
import { DailyBudgetGuard, FileBudgetStore } from "@/lib/security/budget-guard";
import {
  getSafeSiteOrigin,
  sanitizeRedirectPath,
} from "@/lib/supabase/config";
import {
  handleGetPublicReport,
  handleListWorkspaces,
} from "@/lib/workspaces/api-helpers";

describe("Day 6 Production Hardening, Routing, Meterline & Lead Capture", () => {
  beforeEach(() => {
    leadCaptureRateLimiter.reset();
  });

  it("sanitizes OAuth/email callback redirect paths against open redirects", () => {
    expect(sanitizeRedirectPath(null)).toBe("/workspaces");
    expect(sanitizeRedirectPath("/workspaces")).toBe("/workspaces");
    expect(sanitizeRedirectPath("/?workspace=123")).toBe("/?workspace=123");
    expect(sanitizeRedirectPath("//evil.example.com")).toBe("/workspaces");
    expect(sanitizeRedirectPath("/\\evil.example.com")).toBe("/workspaces");
    expect(sanitizeRedirectPath("https://evil.example.com")).toBe(
      "/workspaces"
    );
  });

  it("resolves safe origin preferring explicit runtime origin over static env fallback", () => {
    expect(getSafeSiteOrigin("https://tokenwise-preview.vercel.app/")).toBe(
      "https://tokenwise-preview.vercel.app"
    );
    expect(getSafeSiteOrigin("http://localhost:3001")).toBe(
      "http://localhost:3001"
    );
  });

  it("retains daily budget accounting in memory if disk path is not writable", async () => {
    const unwritableStore = new FileBudgetStore("invalid\0path/budget.json");
    const guard = new DailyBudgetGuard({
      store: unwritableStore,
      capUsd: 5,
      maxRequests: 250,
    });

    const first = await guard.reserveRequest("2026-12-16");
    expect(first.allowed).toBe(true);
    expect(first.status.remainingRequestsToday).toBe(249);

    const status = await guard.getStatus("2026-12-16");
    expect(status.remainingRequestsToday).toBe(249);
  });

  it("attaches Cache-Control: no-store headers on workspace and public report API responses", async () => {
    const mockClient = {
      from() {
        return {
          select() {
            return this;
          },
          eq() {
            return this;
          },
          order: async () => ({ data: [], error: null }),
        };
      },
      async rpc() {
        return { data: [{ status: "not_found" }], error: null };
      },
    } as unknown as SupabaseClient;

    const authedRes = await handleListWorkspaces(async () => ({
      supabase: mockClient,
      user: { id: "user-1" } as unknown as User,
    }));
    expect(authedRes.headers.get("Cache-Control")).toBe("no-store");

    const publicRes = await handleGetPublicReport(
      new Request("http://localhost/api/reports/test", {
        headers: { "x-forwarded-for": "198.51.100.200" },
      }),
      "bad-token",
      async () => mockClient
    );
    expect(publicRes.headers.get("Cache-Control")).toBe("no-store");
  });

  it("calculates quality-aware routing splits and Meterline 20% discount without double-counting", () => {
    const frontierResult = calculateWorkloadCost({
      id: "w-frontier",
      name: "Critical Legal Review",
      provider: "anthropic",
      model: "claude-sonnet-4",
      monthlyRequests: 10000,
      avgInputTokens: 2000,
      avgOutputTokens: 500,
      taskType: "rag_qa",
      qualityRequirement: "must_stay_frontier",
      repeatedInputPrefixPct: 50,
      batchableRequestsPct: 20,
    });
    expect(frontierResult.routing?.available).toBe(false);
    expect(frontierResult.routing?.routedSharePct).toBe(0);
    expect(frontierResult.committedCapacity?.discountPercentage).toBe(20);

    const goodEnoughResult = calculateWorkloadCost({
      id: "w-good",
      name: "Support Bot",
      provider: "anthropic",
      model: "claude-sonnet-4",
      monthlyRequests: 10000,
      avgInputTokens: 2000,
      avgOutputTokens: 500,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedInputPrefixPct: 50,
      batchableRequestsPct: 20,
    });
    expect(goodEnoughResult.routing?.available).toBe(true);
    expect(goodEnoughResult.routing?.routedSharePct).toBe(40);
    expect(goodEnoughResult.routing?.retainedSharePct).toBe(60);
    expect(goodEnoughResult.routing?.monthlySavingsUsd).toBeGreaterThan(0);

    // Verify Meterline 20% adds on top of remaining combined spend (not baseline)
    const combinedFinal = goodEnoughResult.combinedOptimization!.finalMonthlyCostUsd;
    const expectedExtra = Number((combinedFinal * 0.2).toFixed(2));
    expect(
      goodEnoughResult.committedCapacity!.incrementalOnCombinedSavingsUsd
    ).toBeCloseTo(expectedExtra, 2);
  });

  it("validates, persists, and rate-limits zero-login lead capture reports", async () => {
    const capturedRpcCalls: Array<{ fn: string; args: Record<string, unknown> }> = [];
    const mockSupabase = {
      async rpc(fn: string, args: Record<string, unknown>) {
        capturedRpcCalls.push({ fn, args });
        return {
          data: [{ id: "lead-1", created_at: "2026-12-16T00:00:00.000Z" }],
          error: null,
        };
      },
    } as unknown as SupabaseClient;

    const badEmailRes = await handleCreateLeadReport(
      new Request("http://localhost/api/leads/report", {
        method: "POST",
        headers: { "x-forwarded-for": "203.0.113.50" },
        body: JSON.stringify({
          email: "not-an-email",
          workloads: [],
        }),
      }),
      async () => mockSupabase
    );
    expect(badEmailRes.status).toBe(400);

    const validPayload = {
      email: "cto@startup.io",
      companyName: "Acme AI",
      role: "CTO",
      monthlySpendBand: "2000_to_10000",
      reportTitle: "Acme AI Cost Audit",
      wantsMeterlineCall: true,
      wantsPriceDropAlerts: false,
      workloads: [
        {
          id: "w-1",
          name: "Support Bot",
          provider: "anthropic",
          model: "claude-sonnet-4",
          monthlyRequests: 50000,
          avgInputTokens: 2000,
          avgOutputTokens: 500,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedInputPrefixPct: 40,
          batchableRequestsPct: 20,
        },
      ],
    };

    const okRes = await handleCreateLeadReport(
      new Request("http://localhost/api/leads/report", {
        method: "POST",
        headers: { "x-forwarded-for": "203.0.113.51" },
        body: JSON.stringify(validPayload),
      }),
      async () => mockSupabase
    );
    expect(okRes.status).toBe(201);
    const json = (await okRes.json()) as {
      sharePath: string;
      emailStatus: string;
      estimatedMonthlySavingsUsd: number;
    };
    expect(json.sharePath).toMatch(/^\/reports\/[A-Za-z0-9_-]{32,}$/);
    expect(json.estimatedMonthlySavingsUsd).toBeGreaterThan(0);
    expect(capturedRpcCalls).toHaveLength(1);
    expect(capturedRpcCalls[0].fn).toBe("create_lead_shared_report");
    expect(capturedRpcCalls[0].args.p_token_hash).toMatch(/^[a-f0-9]{64}$/);

    // Trigger IP rate limit (>10/min)
    let lastStatus = 201;
    for (let i = 0; i < 11; i++) {
      const res = await handleCreateLeadReport(
        new Request("http://localhost/api/leads/report", {
          method: "POST",
          headers: { "x-forwarded-for": "203.0.113.52" },
          body: JSON.stringify(validPayload),
        }),
        async () => mockSupabase
      );
      lastStatus = res.status;
    }
    expect(lastStatus).toBe(429);
  });
});
