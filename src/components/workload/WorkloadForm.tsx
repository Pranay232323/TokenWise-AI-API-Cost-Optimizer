"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm, useWatch, type Resolver } from "react-hook-form";
import {
  AlertCircle,
  CheckCircle2,
  DatabaseZap,
  Eraser,
  Plus,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CostAnalysisSection } from "@/components/cost/CostAnalysisSection";
import { CloudWorkspaceBar } from "@/components/workspaces/CloudWorkspaceBar";
import { WorkloadRowCard } from "@/components/workload/WorkloadRowCard";
import { WorkloadSummaryBar } from "@/components/workload/WorkloadSummaryBar";
import {
  createEmptyWorkload,
  EXAMPLE_WORKLOADS,
} from "@/config/providers";
import { useWorkloadPersistence } from "@/hooks/useWorkloadPersistence";
import { generateWorkloadId } from "@/lib/utils";
import {
  workloadCollectionSchema,
  type WorkloadFormValues,
} from "@/schemas/workload";
import type { CloudWorkspaceDetail } from "@/types/workspace";
import type { WorkloadDataOrigin, WorkloadInput } from "@/types/workload";

const INITIAL_WORKLOAD_ID = "starter-workload-1";

export interface IncomingWorkloadImport {
  batchId: string;
  workloads: WorkloadInput[];
}

interface WorkloadFormProps {
  incomingImport?: IncomingWorkloadImport | null;
  initialCloudWorkspace?: CloudWorkspaceDetail | null;
}

function isBlankStarterRow(item: WorkloadInput | undefined): boolean {
  if (!item) return false;
  return (
    !item.name.trim() &&
    !item.provider &&
    !item.model &&
    item.monthlyRequests === "" &&
    item.avgInputTokens === "" &&
    item.avgOutputTokens === ""
  );
}

const workloadFormResolver = zodResolver(
  workloadCollectionSchema
) as unknown as Resolver<WorkloadFormValues>;

export function WorkloadForm({
  incomingImport,
  initialCloudWorkspace = null,
}: WorkloadFormProps = {}) {
  const [activeCloudWorkspace, setActiveCloudWorkspace] =
    useState<CloudWorkspaceDetail | null>(initialCloudWorkspace);
  const [submitStatus, setSubmitStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const skipNextPersistRef = useRef(false);
  const lastProcessedBatchIdRef = useRef<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<WorkloadFormValues>({
    resolver: workloadFormResolver,
    defaultValues: {
      workloads:
        initialCloudWorkspace && initialCloudWorkspace.workloads.length > 0
          ? initialCloudWorkspace.workloads
          : [createEmptyWorkload(INITIAL_WORKLOAD_ID)],
    },
    mode: "onBlur",
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "workloads",
  });

  const watchedWorkloads = useWatch({
    control,
    name: "workloads",
  });

  const handleRestoreFromStorage = useCallback(
    (workloads: WorkloadInput[]) => {
      skipNextPersistRef.current = true;
      reset({ workloads });
    },
    [reset]
  );

  const {
    hasHydrated,
    dataOrigin,
    setDataOrigin,
    lastSavedAt,
    storageNotice,
    dismissNotice,
    persistWorkloads,
    clearSavedWorkloads,
  } = useWorkloadPersistence({
    onRestore: handleRestoreFromStorage,
    skipInitialRestore: Boolean(initialCloudWorkspace),
  });

  const currentWorkloads: WorkloadInput[] =
    watchedWorkloads && watchedWorkloads.length > 0
      ? (watchedWorkloads as WorkloadInput[])
      : (fields as unknown as WorkloadInput[]);

  useEffect(() => {
    if (!hasHydrated) return;
    if (activeCloudWorkspace) return;
    if (skipNextPersistRef.current) {
      skipNextPersistRef.current = false;
      return;
    }
    if (watchedWorkloads && watchedWorkloads.length > 0) {
      persistWorkloads(watchedWorkloads as WorkloadInput[]);
    }
  }, [activeCloudWorkspace, hasHydrated, persistWorkloads, watchedWorkloads]);

  useEffect(() => {
    if (
      !incomingImport ||
      incomingImport.workloads.length === 0 ||
      incomingImport.batchId === lastProcessedBatchIdRef.current
    ) {
      return;
    }

    lastProcessedBatchIdRef.current = incomingImport.batchId;

    const shouldReplaceBlankStarter =
      currentWorkloads.length === 1 &&
      dataOrigin !== "example" &&
      isBlankStarterRow(currentWorkloads[0]);

    const nextWorkloads = shouldReplaceBlankStarter
      ? incomingImport.workloads
      : [...currentWorkloads, ...incomingImport.workloads];

    skipNextPersistRef.current = true;
    setDataOrigin("user");
    dismissNotice();
    reset({ workloads: nextWorkloads });
    if (hasHydrated) {
      persistWorkloads(nextWorkloads, "user");
    }
    setSubmitStatus({
      type: "success",
      message: `Added ${incomingImport.workloads.length} extracted workload${
        incomingImport.workloads.length === 1 ? "" : "s"
      } from your plain-English description and saved locally.`,
    });
  }, [
    currentWorkloads,
    dataOrigin,
    dismissNotice,
    hasHydrated,
    incomingImport,
    persistWorkloads,
    reset,
    setDataOrigin,
  ]);

  const handleUserEdit = useCallback(() => {
    if (dataOrigin === "example") {
      setDataOrigin("user");
    }
    if (submitStatus) {
      setSubmitStatus(null);
    }
  }, [dataOrigin, setDataOrigin, submitStatus]);

  const handleAddWorkload = () => {
    setDataOrigin("user");
    setSubmitStatus(null);
    append(createEmptyWorkload(generateWorkloadId()));
  };

  const handleRemoveWorkload = (index: number) => {
    if (fields.length <= 1) return;
    setDataOrigin("user");
    setSubmitStatus(null);
    remove(index);
  };

  const handleLoadExamples = () => {
    const exampleRows: WorkloadInput[] = EXAMPLE_WORKLOADS.map((item) => ({
      ...item,
      id: generateWorkloadId(),
    }));
    setDataOrigin("example");
    setSubmitStatus(null);
    dismissNotice();
    reset({ workloads: exampleRows });
    persistWorkloads(exampleRows, "example");
  };

  const handleResetForm = () => {
    const freshRow = createEmptyWorkload(generateWorkloadId());
    setDataOrigin("user");
    setSubmitStatus(null);
    dismissNotice();
    reset({ workloads: [freshRow] });
    persistWorkloads([freshRow], "user");
  };

  const handleClearSavedData = () => {
    const freshRow = createEmptyWorkload(generateWorkloadId());
    skipNextPersistRef.current = true;
    setSubmitStatus(null);
    reset({ workloads: [freshRow] });
    clearSavedWorkloads();
  };

  const onValidSubmit = (data: WorkloadFormValues) => {
    const originToSave: WorkloadDataOrigin =
      dataOrigin === "example" ? "example" : "user";
    persistWorkloads(data.workloads as WorkloadInput[], originToSave);
    setSubmitStatus({
      type: "success",
      message: `${data.workloads.length} workload${
        data.workloads.length === 1 ? "" : "s"
      } validated and saved in your browser. Cost modeling and provider pricing comparison will run on these validated entries in upcoming stages.`,
    });
  };

  const onInvalidSubmit = () => {
    setSubmitStatus({
      type: "error",
      message:
        "Please fix the highlighted validation errors before saving your workload configuration.",
    });
  };

  return (
    <div className="space-y-6">
      <WorkloadSummaryBar
        workloads={currentWorkloads}
        dataOrigin={dataOrigin}
      />

      {dataOrigin === "example" && (
        <div
          role="status"
          className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-950 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2 sm:items-center">
            <Sparkles
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 sm:mt-0"
              aria-hidden="true"
            />
            <span>
              <strong>Example workloads loaded.</strong> Edit any field to
              customize with your real production numbers, or reset the form to
              start from scratch.
            </span>
          </div>
          <button
            type="button"
            onClick={handleResetForm}
            className="self-start font-semibold text-amber-900 underline underline-offset-2 hover:text-amber-700 sm:self-auto"
          >
            Start blank
          </button>
        </div>
      )}

      {storageNotice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-700 shadow-sm"
        >
          <div className="flex items-center gap-2">
            <DatabaseZap
              className="h-4 w-4 shrink-0 text-teal-700"
              aria-hidden="true"
            />
            <span>{storageNotice}</span>
          </div>
          <button
            type="button"
            onClick={dismissNotice}
            className="font-medium text-slate-500 hover:text-slate-900"
          >
            Dismiss
          </button>
        </div>
      )}

      <CloudWorkspaceBar
        currentWorkloads={currentWorkloads}
        dataOrigin={dataOrigin}
        hasHydrated={hasHydrated}
        initialWorkspace={activeCloudWorkspace}
        onClearLocalStorage={clearSavedWorkloads}
        onWorkspaceLoaded={setActiveCloudWorkspace}
      />

      <form
        onSubmit={handleSubmit(onValidSubmit, onInvalidSubmit)}
        noValidate
        className="space-y-5"
      >
        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddWorkload}
            >
              <Plus className="h-4 w-4 text-teal-700" aria-hidden="true" />
              Add Another Workload
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleLoadExamples}
            >
              <Sparkles className="h-4 w-4 text-amber-600" aria-hidden="true" />
              Load Example Workloads
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetForm}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Form
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClearSavedData}
              className="text-slate-600 hover:bg-red-50 hover:text-red-700"
            >
              <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
              Clear Saved Data
            </Button>
          </div>
        </div>

        {/* Workload Cards */}
        <div className="space-y-4">
          {fields.map((field, index) => (
            <WorkloadRowCard
              key={field.id}
              index={index}
              totalCount={fields.length}
              workload={currentWorkloads[index] ?? (field as unknown as WorkloadInput)}
              dataOrigin={dataOrigin}
              register={register}
              setValue={setValue}
              errors={errors.workloads?.[index]}
              onRemove={handleRemoveWorkload}
              onUserEdit={handleUserEdit}
            />
          ))}
        </div>

        {errors.workloads?.root?.message && (
          <p role="alert" className="text-sm font-medium text-red-600">
            {errors.workloads.root.message}
          </p>
        )}

        {/* Submit / Persistence Footer */}
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="text-xs text-slate-500">
            {hasHydrated ? (
              lastSavedAt ? (
                <span>
                  Auto-saved locally in browser ({" "}
                  <span className="font-mono">
                    {new Date(lastSavedAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  ). Reloading the page preserves your entries.
                </span>
              ) : (
                <span>
                  Entries auto-save locally in your browser as you edit.
                </span>
              )
            ) : (
              <span>Initializing local draft persistence...</span>
            )}
          </div>

          <Button type="submit" size="lg">
            Validate &amp; Save Workloads
          </Button>
        </div>

        {submitStatus && (
          <div
            role={submitStatus.type === "error" ? "alert" : "status"}
            className={
              submitStatus.type === "success"
                ? "flex items-start gap-3 rounded-xl border border-teal-200 bg-teal-50/70 p-4 text-sm text-teal-950"
                : "flex items-start gap-3 rounded-xl border border-red-200 bg-red-50/80 p-4 text-sm text-red-900"
            }
          >
            {submitStatus.type === "success" ? (
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-teal-700"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                aria-hidden="true"
              />
            )}
            <p className="text-xs leading-relaxed sm:text-sm">
              {submitStatus.message}
            </p>
          </div>
        )}
      </form>

      <CostAnalysisSection workloads={currentWorkloads} />
    </div>
  );
}
