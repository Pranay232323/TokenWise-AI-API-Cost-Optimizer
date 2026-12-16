import {
  WorkloadForm,
  type IncomingWorkloadImport,
} from "@/components/workload/WorkloadForm";
import type { CloudWorkspaceDetail } from "@/types/workspace";

interface WorkloadOptimizerSectionProps {
  incomingImport?: IncomingWorkloadImport | null;
  initialCloudWorkspace?: CloudWorkspaceDetail | null;
}

export function WorkloadOptimizerSection({
  incomingImport,
  initialCloudWorkspace = null,
}: WorkloadOptimizerSectionProps = {}) {
  return (
    <section
      id="optimizer"
      aria-labelledby="optimizer-heading"
      className="py-10 sm:py-14"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              Workload Configuration
            </p>
            <h2
              id="optimizer-heading"
              className="mt-1 text-2xl font-bold tracking-tight text-slate-900"
            >
              Configure Your AI Workloads
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
              Add one or more production AI workloads below, or extract them
              from plain English below. Your entries are validated with Zod and
              automatically persisted in local browser storage.
            </p>
          </div>
        </div>

        <WorkloadForm
          incomingImport={incomingImport}
          initialCloudWorkspace={initialCloudWorkspace}
        />
      </div>
    </section>
  );
}
