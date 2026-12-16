"use client";

import { useCallback, useState } from "react";
import { PlainEnglishIntakeSection } from "@/components/sections/PlainEnglishIntakeSection";
import type { IncomingWorkloadImport } from "@/components/workload/WorkloadForm";
import { WorkloadOptimizerSection } from "@/components/workload/WorkloadOptimizerSection";
import { generateWorkloadId } from "@/lib/utils";
import type { CloudWorkspaceDetail } from "@/types/workspace";
import type { WorkloadInput } from "@/types/workload";

interface OptimizerWorkspaceProps {
  initialCloudWorkspace?: CloudWorkspaceDetail | null;
}

export function OptimizerWorkspace({
  initialCloudWorkspace = null,
}: OptimizerWorkspaceProps = {}) {
  const [incomingImport, setIncomingImport] =
    useState<IncomingWorkloadImport | null>(null);

  const handleConfirmExtractedWorkloads = useCallback(
    (workloads: WorkloadInput[]) => {
      setIncomingImport({
        batchId: generateWorkloadId(),
        workloads,
      });

      if (typeof document !== "undefined") {
        const target = document.getElementById("optimizer");
        if (target && typeof target.scrollIntoView === "function") {
          target.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    },
    []
  );

  return (
    <>
      <WorkloadOptimizerSection
        incomingImport={incomingImport}
        initialCloudWorkspace={initialCloudWorkspace}
      />
      <PlainEnglishIntakeSection
        onConfirmWorkloads={handleConfirmExtractedWorkloads}
      />
    </>
  );
}
