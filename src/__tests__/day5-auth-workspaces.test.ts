import crypto from "node:crypto";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import {
  handleCreateWorkspace,
  handleDeleteWorkspace,
  handleGetWorkspace,
  handleImportWorkspaces,
  handleListWorkspaces,
  handleUpdateWorkspace,
} from "@/lib/workspaces/api-helpers";
import type { ValidatedWorkload } from "@/types/workload";

interface DbState {
  workspaces: Array<Record<string, unknown>>;
  workspace_workloads: Array<Record<string, unknown>>;
  shared_reports: Array<Record<string, unknown>>;
}

function createInMemorySupabaseMock(initial?: Partial<DbState>) {
  const state: DbState = {
    workspaces: initial?.workspaces ?? [],
    workspace_workloads: initial?.workspace_workloads ?? [],
    shared_reports: initial?.shared_reports ?? [],
  };

  function makeQuery(table: keyof DbState) {
    let op: "select" | "insert" | "update" | "delete" = "select";
    let selectCols = "*";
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
        if (mode === "single") {
          return { data: inserted[0], error: null };
        }
        return { data: inserted, error: null };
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
        if (mode === "single") {
          return updated[0]
            ? { data: updated[0], error: null }
            : { data: null, error: { message: "Not found" } };
        }
        return { data: updated, error: null };
      }

      if (op === "delete") {
        const removed: Array<Record<string, unknown>> = [];
        for (let i = rows.length - 1; i >= 0; i--) {
          if (matchesFilters(rows[i])) {
            removed.push(rows[i]);
            rows.splice(i, 1);
          }
        }
        // Cascade delete child workloads/shares when deleting a workspace
        if (table === "workspaces") {
          const removedIds = new Set(removed.map((r) => r.id));
          state.workspace_workloads = state.workspace_workloads.filter(
            (w) => !removedIds.has(w.workspace_id)
          );
          state.shared_reports = state.shared_reports.filter(
            (s) => !removedIds.has(s.workspace_id)
          );
        }
        return { data: removed, error: null };
      }

      // SELECT
      let selected = rows.filter(matchesFilters).map((r) => ({ ...r }));
      if (table === "workspaces" && selectCols.includes("workspace_workloads(count)")) {
        selected = selected.map((ws) => ({
          ...ws,
          workspace_workloads: [
            {
              count: state.workspace_workloads.filter(
                (w) => w.workspace_id === ws.id
              ).length,
            },
          ],
        }));
      }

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
      select(cols = "*") {
        selectCols = cols;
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
    } as unknown as SupabaseClient,
  };
}

const SAMPLE_WORKLOAD: ValidatedWorkload = {
  id: "wl-support-1",
  name: "Support Chatbot",
  provider: "openai",
  model: "gpt-4.1",
  monthlyRequests: 40000,
  avgInputTokens: 2000,
  avgOutputTokens: 500,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedInputPrefixPct: 40,
  batchableRequestsPct: 10,
};

function makeUser(id: string, email: string): User {
  return { id, email } as unknown as User;
}

describe("Day 5 Auth & Cloud Workspaces (Mocked Supabase)", () => {
  it("rejects unauthenticated requests with 401 across protected workspace endpoints", async () => {
    const { client } = createInMemorySupabaseMock();
    const anonAuth = async () => ({ supabase: client, user: null });

    const listRes = await handleListWorkspaces(anonAuth);
    expect(listRes.status).toBe(401);

    const createRes = await handleCreateWorkspace(
      new Request("http://localhost/api/workspaces", {
        method: "POST",
        body: JSON.stringify({ name: "Test", workloads: [SAMPLE_WORKLOAD] }),
      }),
      anonAuth
    );
    expect(createRes.status).toBe(401);

    const importRes = await handleImportWorkspaces(
      new Request("http://localhost/api/workspaces/import", {
        method: "POST",
        body: JSON.stringify({ name: "Import", workloads: [SAMPLE_WORKLOAD] }),
      }),
      anonAuth
    );
    expect(importRes.status).toBe(401);

    const fakeId = crypto.randomUUID();
    expect((await handleGetWorkspace(fakeId, anonAuth)).status).toBe(401);
    expect(
      (
        await handleUpdateWorkspace(
          new Request(`http://localhost/api/workspaces/${fakeId}`, {
            method: "PATCH",
            body: JSON.stringify({ name: "X", workloads: [SAMPLE_WORKLOAD] }),
          }),
          fakeId,
          anonAuth
        )
      ).status
    ).toBe(401);
    expect((await handleDeleteWorkspace(fakeId, anonAuth)).status).toBe(401);
  });

  it("returns 503 gracefully when Supabase client is unavailable", async () => {
    const unconfiguredAuth = async () => ({ supabase: null, user: null });
    const res = await handleListWorkspaces(unconfiguredAuth);
    expect(res.status).toBe(503);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("SUPABASE_NOT_CONFIGURED");
  });

  it("supports save, list, load, update, and delete workspace for authenticated owner", async () => {
    const { client } = createInMemorySupabaseMock();
    const userA = makeUser("user-a-uuid", "alice@example.com");
    const authA = async () => ({ supabase: client, user: userA });

    const createRes = await handleCreateWorkspace(
      new Request("http://localhost/api/workspaces", {
        method: "POST",
        body: JSON.stringify({
          name: "Alice Production",
          workloads: [SAMPLE_WORKLOAD],
        }),
      }),
      authA
    );
    expect(createRes.status).toBe(201);
    const { workspace: created } = (await createRes.json()) as {
      workspace: { id: string; name: string; workloads: ValidatedWorkload[] };
    };
    expect(created.name).toBe("Alice Production");
    expect(created.workloads).toHaveLength(1);

    const listRes = await handleListWorkspaces(authA);
    expect(listRes.status).toBe(200);
    const { workspaces } = (await listRes.json()) as {
      workspaces: Array<{ id: string; workloadCount: number }>;
    };
    expect(workspaces).toHaveLength(1);
    expect(workspaces[0].workloadCount).toBe(1);

    const getRes = await handleGetWorkspace(created.id, authA);
    expect(getRes.status).toBe(200);

    const updatedWorkload: ValidatedWorkload = {
      ...SAMPLE_WORKLOAD,
      monthlyRequests: 60000,
    };
    const updateRes = await handleUpdateWorkspace(
      new Request(`http://localhost/api/workspaces/${created.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: "Alice Updated",
          workloads: [updatedWorkload],
        }),
      }),
      created.id,
      authA
    );
    expect(updateRes.status).toBe(200);
    const { workspace: updated } = (await updateRes.json()) as {
      workspace: { name: string; workloads: ValidatedWorkload[] };
    };
    expect(updated.name).toBe("Alice Updated");
    expect(updated.workloads[0].monthlyRequests).toBe(60000);

    const deleteRes = await handleDeleteWorkspace(created.id, authA);
    expect(deleteRes.status).toBe(200);

    const afterDeleteRes = await handleGetWorkspace(created.id, authA);
    expect(afterDeleteRes.status).toBe(404);
  });

  it("enforces cross-user isolation so User B cannot read, update, or delete User A workspaces", async () => {
    const { client } = createInMemorySupabaseMock();
    const userA = makeUser("user-a-uuid", "alice@example.com");
    const userB = makeUser("user-b-uuid", "bob@example.com");
    const authA = async () => ({ supabase: client, user: userA });
    const authB = async () => ({ supabase: client, user: userB });

    const createRes = await handleCreateWorkspace(
      new Request("http://localhost/api/workspaces", {
        method: "POST",
        body: JSON.stringify({
          name: "Alice Secret Workspace",
          workloads: [SAMPLE_WORKLOAD],
        }),
      }),
      authA
    );
    const { workspace } = (await createRes.json()) as {
      workspace: { id: string };
    };

    expect((await handleGetWorkspace(workspace.id, authB)).status).toBe(404);

    const updateAsB = await handleUpdateWorkspace(
      new Request(`http://localhost/api/workspaces/${workspace.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: "Hijacked",
          workloads: [SAMPLE_WORKLOAD],
        }),
      }),
      workspace.id,
      authB
    );
    expect(updateAsB.status).toBe(404);

    const deleteAsB = await handleDeleteWorkspace(workspace.id, authB);
    expect(deleteAsB.status).toBe(404);

    // Owner A still retains intact workspace
    const verifyA = await handleGetWorkspace(workspace.id, authA);
    expect(verifyA.status).toBe(200);
  });

  it("imports local workloads and prevents duplicate cloud imports", async () => {
    const { client } = createInMemorySupabaseMock();
    const userA = makeUser("user-a-uuid", "alice@example.com");
    const authA = async () => ({ supabase: client, user: userA });

    const firstImport = await handleImportWorkspaces(
      new Request("http://localhost/api/workspaces/import", {
        method: "POST",
        body: JSON.stringify({
          name: "Imported Draft",
          workloads: [SAMPLE_WORKLOAD],
        }),
      }),
      authA
    );
    expect(firstImport.status).toBe(201);
    const firstBody = (await firstImport.json()) as {
      duplicatePrevented: boolean;
      workspace: { id: string };
    };
    expect(firstBody.duplicatePrevented).toBe(false);

    // Second identical import returns existing workspace without duplicating
    const secondImport = await handleImportWorkspaces(
      new Request("http://localhost/api/workspaces/import", {
        method: "POST",
        body: JSON.stringify({
          name: "Imported Draft",
          workloads: [SAMPLE_WORKLOAD],
        }),
      }),
      authA
    );
    expect(secondImport.status).toBe(200);
    const secondBody = (await secondImport.json()) as {
      duplicatePrevented: boolean;
      workspace: { id: string };
    };
    expect(secondBody.duplicatePrevented).toBe(true);
    expect(secondBody.workspace.id).toBe(firstBody.workspace.id);

    // Validation error returns 400 cleanly
    const badImport = await handleImportWorkspaces(
      new Request("http://localhost/api/workspaces/import", {
        method: "POST",
        body: JSON.stringify({
          name: "Broken Draft",
          workloads: [{ ...SAMPLE_WORKLOAD, monthlyRequests: -5 }],
        }),
      }),
      authA
    );
    expect(badImport.status).toBe(400);
  });
});
