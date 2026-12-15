"use client";

import { ResultsDashboard } from "@/components/dashboard/ResultsDashboard";
import type { WorkloadInput } from "@/types/workload";

interface CostAnalysisSectionProps {
  workloads: WorkloadInput[];
}

export function CostAnalysisSection({ workloads }: CostAnalysisSectionProps) {
  return <ResultsDashboard workloads={workloads} />;
}
