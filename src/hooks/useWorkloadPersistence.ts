"use client";

import { useCallback, useEffect, useState } from "react";
import {
  clearWorkloadsFromStorage,
  loadWorkloadsFromStorage,
  saveWorkloadsToStorage,
} from "@/lib/storage";
import type { WorkloadDataOrigin, WorkloadInput } from "@/types/workload";

interface UseWorkloadPersistenceOptions {
  onRestore: (workloads: WorkloadInput[], origin: WorkloadDataOrigin) => void;
  skipInitialRestore?: boolean;
}

export function useWorkloadPersistence({
  onRestore,
  skipInitialRestore = false,
}: UseWorkloadPersistenceOptions) {
  const [hasHydrated, setHasHydrated] = useState(false);
  const [dataOrigin, setDataOrigin] = useState<WorkloadDataOrigin>("user");
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [storageNotice, setStorageNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!skipInitialRestore) {
      const result = loadWorkloadsFromStorage();

      if (result.hadCorruptedData) {
        setStorageNotice(
          "Previously saved browser data was malformed and has been safely reset."
        );
      } else if (result.state) {
        setDataOrigin(result.state.origin);
        setLastSavedAt(result.state.updatedAt);
        onRestore(result.state.workloads, result.state.origin);
      }
    }

    setHasHydrated(true);
  }, [onRestore, skipInitialRestore]);

  const persistWorkloads = useCallback(
    (workloads: WorkloadInput[], originOverride?: WorkloadDataOrigin) => {
      if (!hasHydrated) return;
      const nextOrigin = originOverride ?? dataOrigin;
      if (originOverride) {
        setDataOrigin(originOverride);
      }
      const saved = saveWorkloadsToStorage(workloads, nextOrigin);
      if (saved) {
        setLastSavedAt(new Date().toISOString());
      }
    },
    [dataOrigin, hasHydrated]
  );

  const clearSavedWorkloads = useCallback(() => {
    clearWorkloadsFromStorage();
    setDataOrigin("user");
    setLastSavedAt(null);
    setStorageNotice("Saved browser data has been cleared.");
  }, []);

  const dismissNotice = useCallback(() => {
    setStorageNotice(null);
  }, []);

  return {
    hasHydrated,
    dataOrigin,
    setDataOrigin,
    lastSavedAt,
    storageNotice,
    dismissNotice,
    persistWorkloads,
    clearSavedWorkloads,
  };
}
