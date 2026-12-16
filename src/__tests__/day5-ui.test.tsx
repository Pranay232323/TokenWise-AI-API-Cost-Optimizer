import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { PublicSharedReportView } from "@/components/reports/PublicSharedReportView";
import { CloudWorkspaceBar } from "@/components/workspaces/CloudWorkspaceBar";
import { WorkspacesListClient } from "@/components/workspaces/WorkspacesListClient";
import { PRICING_CATALOG_METADATA } from "@/config/pricing-catalog";
import { saveWorkloadsToStorage, WORKLOAD_STORAGE_KEY } from "@/lib/storage";
import type { ValidatedWorkload } from "@/types/workload";

vi.mock("@/lib/supabase/config", () => ({
  isSupabaseConfigured: vi.fn(() => true),
  getSafeSiteOrigin: vi.fn(() => "http://localhost:3000"),
  getSupabaseConfig: vi.fn(() => ({
    url: "https://example.supabase.co",
    anonKey: "anon-test-key",
  })),
}));

const mockGetUser = vi.fn();
const mockOnAuthStateChange = vi.fn(() => ({
  data: { subscription: { unsubscribe: vi.fn() } },
}));

vi.mock("@/lib/supabase/client", () => ({
  createBrowserSupabaseClient: vi.fn(() => ({
    auth: {
      getUser: mockGetUser,
      onAuthStateChange: mockOnAuthStateChange,
    },
  })),
}));

const SAMPLE_WORKLOAD: ValidatedWorkload = {
  id: "wl-1",
  name: "Support Bot",
  provider: "openai",
  model: "gpt-4.1",
  monthlyRequests: 10000,
  avgInputTokens: 1000,
  avgOutputTokens: 250,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedInputPrefixPct: 50,
  batchableRequestsPct: 20,
};

describe("Day 5 UI Components", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it("renders read-only shared report with cost summary, no edit links, and catalog mismatch warning", () => {
    render(
      <PublicSharedReportView
        configured
        result={{
          status: "valid",
          reportTitle: "Shared Q4 AI Cost Report",
          workloads: [SAMPLE_WORKLOAD],
          catalogVersion: "2025-01-01.1",
          catalogVerifiedDate: "2025-01-01",
          createdAt: "2026-12-16T00:00:00.000Z",
          expiresAt: null,
        }}
      />
    );

    expect(screen.getByText("Shared Q4 AI Cost Report")).toBeInTheDocument();
    expect(screen.getByText(/read-only shared report/i)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /edit workloads/i })).toBeNull();
    expect(
      screen.getByText(
        new RegExp(`catalog v2025-01-01\\.1.*${PRICING_CATALOG_METADATA.catalogVersion}`, "i")
      )
    ).toBeInTheDocument();
  });

  it("renders clear revoked and expired states on public report view", () => {
    const { rerender } = render(
      <PublicSharedReportView configured result={{ status: "revoked" }} />
    );
    expect(
      screen.getByText(/this shared report link was revoked/i)
    ).toBeInTheDocument();

    rerender(
      <PublicSharedReportView configured result={{ status: "expired" }} />
    );
    expect(
      screen.getByText(/this shared report link has expired/i)
    ).toBeInTheDocument();
  });

  it("supports localStorage import flow and preserves local data if import fails", async () => {
    saveWorkloadsToStorage([SAMPLE_WORKLOAD], "user");
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1", email: "user@example.com" } },
    });

    const onClearLocalStorage = vi.fn(() => {
      window.localStorage.removeItem(WORKLOAD_STORAGE_KEY);
    });

    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: { message: "Database temporarily unreachable" } }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <CloudWorkspaceBar
        currentWorkloads={[SAMPLE_WORKLOAD]}
        dataOrigin="user"
        hasHydrated
        onClearLocalStorage={onClearLocalStorage}
      />
    );

    const importBtn = await screen.findByRole("button", {
      name: /import local workloads/i,
    });
    fireEvent.click(importBtn);

    await waitFor(() => {
      expect(
        screen.getByText(/database temporarily unreachable/i)
      ).toBeInTheDocument();
    });
    // Failed import MUST keep local data intact!
    expect(onClearLocalStorage).not.toHaveBeenCalled();
    expect(window.localStorage.getItem(WORKLOAD_STORAGE_KEY)).not.toBeNull();

    // Retry with success -> local data cleared
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        duplicatePrevented: false,
        workspace: {
          id: "ws-imported-1",
          name: "Imported Browser Workloads",
          catalogVersion: PRICING_CATALOG_METADATA.catalogVersion,
          lastVerifiedDate: PRICING_CATALOG_METADATA.lastVerifiedDate,
          createdAt: "2026-12-16T00:00:00.000Z",
          updatedAt: "2026-12-16T00:00:00.000Z",
          workloads: [SAMPLE_WORKLOAD],
        },
      }),
    });

    fireEvent.click(
      screen.getByRole("button", { name: /import local workloads/i })
    );

    await waitFor(() => {
      expect(onClearLocalStorage).toHaveBeenCalledTimes(1);
    });
    expect(window.localStorage.getItem(WORKLOAD_STORAGE_KEY)).toBeNull();

    vi.unstubAllGlobals();
  });

  it("renders workspace list and requires delete confirmation before removing a workspace", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ deleted: true }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <WorkspacesListClient
        userEmail="alice@example.com"
        initialWorkspaces={[
          {
            id: "ws-1",
            name: "Production Workload",
            catalogVersion: "2026-12-14.2",
            lastVerifiedDate: "2026-12-14",
            workloadCount: 2,
            createdAt: "2026-12-16T00:00:00.000Z",
            updatedAt: "2026-12-16T00:00:00.000Z",
          },
        ]}
      />
    );

    expect(screen.getByText("Production Workload")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /delete/i }));
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /confirm/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith("/api/workspaces/ws-1", {
        method: "DELETE",
      });
    });

    vi.unstubAllGlobals();
  });
});
