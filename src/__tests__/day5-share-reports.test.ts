import crypto from "node:crypto";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it } from "vitest";
import {
  generateShareToken,
  getShareTokenPrefix,
  hashShareToken,
  isShareTokenFormatValid,
} from "@/lib/security/share-tokens";
import {
  handleCreateWorkspace,
  handleCreateWorkspaceShare,
  handleGetPublicReport,
  handleRevokeWorkspaceShare,
  publicReportRateLimiter,
} from "@/lib/workspaces/api-helpers";
import type { ValidatedWorkload } from "@/types/workload";

interface DbState {
  workspaces: Array<Record<string, unknown>>;
  workspace_workloads: Array<Record<string, unknown>>;
  shared_reports: Array<Record<string, unknown>>;
}

function createShareMockSupabase() {
  const state: DbState = {
    workspaces: [],
    workspace_workloads: [],
    shared_reports: [],
  };

  function makeQuery(table: keyof DbState) {
    let op: "select" | "insert" | "update" | "delete" = "select";
    let payload: Record<string, unknown> | Array<Record<string, unknown>> | null =
      null;
    const eqFilters: Array<{ col: string; val: unknown }> = [];
    let orderCol: string | null = null;
    let orderAsc = true;

    const execute = async (mode: "many" | "single" | "maybeSingle") => {
      const rows = state[table];
      const matchesFilters = (row: Record<string, unknown>) =>
        eqFilters.every((f) => row[f.col] === f.val);

      if (op === "insert") {
        const items = Array.isArray(payload) ? payload : [payload!];
        const inserted = items.map((item) => {
          const now = new Date().toISOString();
          const record: Record<string, unknown> = {
            id: crypto.randomUUID(),
            created_at: now,
            updated_at: now,
            revoked_at: null,
            ...item,
          };
          rows.push(record);
          return record;
        });
        return mode === "single"
          ? { data: inserted[0], error: null }
          : { data: inserted, error: null };
      }

      if (op === "update") {
        const updated: Array<Record<string, unknown>> = [];
        for (const row of rows) {
          if (matchesFilters(row)) {
            Object.assign(row, payload, { updated_at: new Date().toISOString() });
            updated.push({ ...row });
          }
        }
        if (mode === "maybeSingle") {
          return { data: updated[0] ?? null, error: null };
        }
        return { data: updated[0] ?? null, error: null };
      }

      if (op === "delete") {
        const removed: Array<Record<string, unknown>> = [];
        for (let i = rows.length - 1; i >= 0; i--) {
          if (matchesFilters(rows[i])) {
            removed.push(rows[i]);
            rows.splice(i, 1);
          }
        }
        return { data: removed, error: null };
      }

      const selected = rows.filter(matchesFilters).map((r) => ({ ...r }));
      if (orderCol) {
        const col = orderCol;
        selected.sort((a, b) => {
          const av = a[col] as number | string;
          const bv = b[col] as number | string;
          if (av < bv) return orderAsc ? -1 : 1;
          if (av > bv) return orderAsc ? 1 : -1;
          return 0;
        });
      }

      if (mode === "maybeSingle") {
        return { data: selected[0] ?? null, error: null };
      }
      if (mode === "single") {
        return selected[0]
          ? { data: selected[0], error: null }
          : { data: null, error: { message: "Not found" } };
      }
      return { data: selected, error: null };
    };

    const builder = {
      select() {
        return builder;
      },
      insert(data: Record<string, unknown> | Array<Record<string, unknown>>) {
        op = "insert";
        payload = data;
        return builder;
      },
      update(data: Record<string, unknown>) {
        op = "update";
        payload = data;
        return builder;
      },
      delete() {
        op = "delete";
        return builder;
      },
      eq(col: string, val: unknown) {
        eqFilters.push({ col, val });
        return builder;
      },
      order(col: string, opts?: { ascending?: boolean }) {
        orderCol = col;
        orderAsc = opts?.ascending ?? true;
        return builder;
      },
      single() {
        return execute("single");
      },
      maybeSingle() {
        return execute("maybeSingle");
      },
      then(
        onFulfilled?: (value: unknown) => unknown,
        onRejected?: (reason: unknown) => unknown
      ) {
        return execute("many").then(onFulfilled, onRejected);
      },
    };

    return builder;
  }

  return {
    state,
    client: {
      from(table: keyof DbState) {
        return makeQuery(table);
      },
      async rpc(fnName: string, args: { p_token_hash: string }) {
        if (fnName !== "get_shared_report_by_hash") {
          return { data: null, error: { message: "Unknown RPC" } };
        }
        const match = state.shared_reports.find(
          (r) => r.token_hash === args.p_token_hash
        );
        if (!match) {
          return { data: [{ status: "not_found" }], error: null };
        }
        if (match.revoked_at) {
          return { data: [{ status: "revoked" }], error: null };
        }
        if (
          typeof match.expires_at === "string" &&
          new Date(match.expires_at).getTime() <= Date.now()
        ) {
          return { data: [{ status: "expired" }], error: null };
        }
        return {
          data: [
            {
              status: "valid",
              report_title: match.report_title,
              workloads_snapshot: match.workloads_snapshot,
              catalog_version: match.catalog_version,
              catalog_verified_date: match.catalog_verified_date,
              created_at: match.created_at,
              expires_at: match.expires_at,
            },
          ],
          error: null,
        };
      },
    } as unknown as SupabaseClient,
  };
}

const SAMPLE_WORKLOAD: ValidatedWorkload = {
  id: "wl-rag-1",
  name: "Enterprise RAG Search",
  provider: "anthropic",
  model: "claude-sonnet-4",
  monthlyRequests: 15000,
  avgInputTokens: 3000,
  avgOutputTokens: 450,
  taskType: "rag_qa",
  qualityRequirement: "must_stay_frontier",
  repeatedInputPrefixPct: 60,
  batchableRequestsPct: 0,
};

describe("Day 5 Shareable Reports & Token Security", () => {
  beforeEach(() => {
    publicReportRateLimiter.reset();
  });

  it("generates cryptographically random URL-safe tokens and deterministic SHA-256 hashes", () => {
    const token1 = generateShareToken();
    const token2 = generateShareToken();

    expect(token1).not.toBe(token2);
    expect(isShareTokenFormatValid(token1)).toBe(true);
    expect(isShareTokenFormatValid("bad token!")).toBe(false);

    const hash1 = hashShareToken(token1);
    expect(hash1).toMatch(/^[a-f0-9]{64}$/);
    expect(hash1).toBe(hashShareToken(token1));
    expect(hash1).not.toBe(token1);
    expect(getShareTokenPrefix(token1)).toHaveLength(8);
  });

  it("stores only token hash in DB, serves public report without private user fields, and supports revocation + expiry", async () => {
    const { state, client } = createShareMockSupabase();
    const owner = { id: "owner-1", email: "owner@company.com" } as unknown as User;
    const otherUser = {
      id: "other-2",
      email: "other@company.com",
    } as unknown as User;

    const ownerAuth = async () => ({ supabase: client, user: owner });
    const otherAuth = async () => ({ supabase: client, user: otherUser });
    const publicClient = async () => client;

    const wsRes = await handleCreateWorkspace(
      new Request("http://localhost/api/workspaces", {
        method: "POST",
        body: JSON.stringify({
          name: "Q4 Cost Audit",
          workloads: [SAMPLE_WORKLOAD],
        }),
      }),
      ownerAuth
    );
    const { workspace } = (await wsRes.json()) as {
      workspace: { id: string };
    };

    const shareRes = await handleCreateWorkspaceShare(
      new Request(`http://localhost/api/workspaces/${workspace.id}/shares`, {
        method: "POST",
        body: JSON.stringify({
          reportTitle: "Executive AI Cost Snapshot",
          expiresInDays: 7,
        }),
      }),
      workspace.id,
      ownerAuth
    );
    expect(shareRes.status).toBe(201);
    const shareBody = (await shareRes.json()) as {
      shareReport: { id: string; reportTitle: string };
      sharePath: string;
    };
    const rawToken = shareBody.sharePath.replace("/reports/", "");

    // Verify raw token is NOT persisted in shared_reports rows
    expect(state.shared_reports).toHaveLength(1);
    expect(state.shared_reports[0].token_hash).toBe(hashShareToken(rawToken));
    expect(JSON.stringify(state.shared_reports[0])).not.toContain(rawToken);

    // Public recipient reads valid report without signing in
    const publicRes = await handleGetPublicReport(
      new Request(`http://localhost/api/reports/${rawToken}`, {
        headers: { "x-forwarded-for": "203.0.113.10" },
      }),
      rawToken,
      publicClient
    );
    expect(publicRes.status).toBe(200);
    const publicJson = (await publicRes.json()) as {
      report: Record<string, unknown>;
    };
    expect(publicJson.report.reportTitle).toBe("Executive AI Cost Snapshot");
    // No owner email, user_id, or workspace_id leaked
    const serialized = JSON.stringify(publicJson.report);
    expect(serialized).not.toContain("owner@company.com");
    expect(serialized).not.toContain("owner-1");
    expect(serialized).not.toContain(workspace.id);

    // Invalid token returns 404
    const badRes = await handleGetPublicReport(
      new Request("http://localhost/api/reports/invalid", {
        headers: { "x-forwarded-for": "203.0.113.11" },
      }),
      "not_a_real_token_12345678901234567890",
      publicClient
    );
    expect(badRes.status).toBe(404);

    // Non-owner cannot revoke owner's share link
    const revokeAsOther = await handleRevokeWorkspaceShare(
      workspace.id,
      shareBody.shareReport.id,
      otherAuth
    );
    expect(revokeAsOther.status).toBe(404);

    // Owner revokes share link -> public lookup returns 410 Gone
    const revokeAsOwner = await handleRevokeWorkspaceShare(
      workspace.id,
      shareBody.shareReport.id,
      ownerAuth
    );
    expect(revokeAsOwner.status).toBe(200);

    const revokedLookup = await handleGetPublicReport(
      new Request(`http://localhost/api/reports/${rawToken}`, {
        headers: { "x-forwarded-for": "203.0.113.12" },
      }),
      rawToken,
      publicClient
    );
    expect(revokedLookup.status).toBe(410);

    // Expired non-revoked report returns 410 Gone
    state.shared_reports[0].revoked_at = null;
    state.shared_reports[0].expires_at = new Date(
      Date.now() - 60_000
    ).toISOString();

    const expiredLookup = await handleGetPublicReport(
      new Request(`http://localhost/api/reports/${rawToken}`, {
        headers: { "x-forwarded-for": "203.0.113.13" },
      }),
      rawToken,
      publicClient
    );
    expect(expiredLookup.status).toBe(410);
  });

  it("rate limits excessive public report lookup requests from the same IP", async () => {
    const { client } = createShareMockSupabase();
    const publicClient = async () => client;

    let lastStatus = 404;
    for (let i = 0; i < 31; i++) {
      const res = await handleGetPublicReport(
        new Request("http://localhost/api/reports/missing", {
          headers: { "x-forwarded-for": "198.51.100.77" },
        }),
        "missing_token_placeholder_123456789012",
        publicClient
      );
      lastStatus = res.status;
    }

    expect(lastStatus).toBe(429);
  });
});
