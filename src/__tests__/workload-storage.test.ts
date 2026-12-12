import { beforeEach, describe, expect, it } from "vitest";
import {
  clearWorkloadsFromStorage,
  loadWorkloadsFromStorage,
  parseStoredWorkloadState,
  saveWorkloadsToStorage,
  WORKLOAD_STORAGE_KEY,
} from "@/lib/storage";
import type { WorkloadInput } from "@/types/workload";

const sampleWorkload: WorkloadInput = {
  id: "wl-test-1",
  name: "RAG Knowledge Assistant",
  provider: "google_gemini",
  model: "gemini-2.5-flash",
  monthlyRequests: 25000,
  avgInputTokens: 2400,
  avgOutputTokens: 400,
  taskType: "rag_qa",
  qualityRequirement: "good_enough",
  repeatedInputPrefixPct: 60,
  batchableRequestsPct: 0,
};

describe("localStorage workload persistence", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("saves and restores valid workload entries", () => {
    const saved = saveWorkloadsToStorage([sampleWorkload], "user");
    expect(saved).toBe(true);

    const loaded = loadWorkloadsFromStorage();
    expect(loaded.hadCorruptedData).toBe(false);
    expect(loaded.state).not.toBeNull();
    expect(loaded.state?.origin).toBe("user");
    expect(loaded.state?.workloads).toHaveLength(1);
    expect(loaded.state?.workloads[0].name).toBe("RAG Knowledge Assistant");
    expect(loaded.state?.workloads[0].model).toBe("gemini-2.5-flash");
  });

  it("handles malformed JSON in localStorage safely and clears it", () => {
    window.localStorage.setItem(WORKLOAD_STORAGE_KEY, "{not-valid-json");

    const loaded = loadWorkloadsFromStorage();
    expect(loaded.hadCorruptedData).toBe(true);
    expect(loaded.state).toBeNull();
    expect(window.localStorage.getItem(WORKLOAD_STORAGE_KEY)).toBeNull();
  });

  it("rejects structurally invalid stored payloads", () => {
    const invalidPayload = JSON.stringify({
      version: 99,
      origin: "unknown",
      workloads: [],
    });

    const parsed = parseStoredWorkloadState(invalidPayload);
    expect(parsed.hadCorruptedData).toBe(true);
    expect(parsed.state).toBeNull();
  });

  it("sanitizes stale model IDs if a stored model does not match its provider", () => {
    const mismatchedPayload = JSON.stringify({
      version: 1,
      origin: "user",
      updatedAt: new Date().toISOString(),
      workloads: [
        {
          ...sampleWorkload,
          provider: "deepseek",
          model: "gpt-4o",
        },
      ],
    });

    const parsed = parseStoredWorkloadState(mismatchedPayload);
    expect(parsed.hadCorruptedData).toBe(false);
    expect(parsed.state?.workloads[0].provider).toBe("deepseek");
    expect(parsed.state?.workloads[0].model).toBe("");
  });

  it("clears saved data cleanly", () => {
    saveWorkloadsToStorage([sampleWorkload], "user");
    clearWorkloadsFromStorage();
    expect(window.localStorage.getItem(WORKLOAD_STORAGE_KEY)).toBeNull();
  });
});
