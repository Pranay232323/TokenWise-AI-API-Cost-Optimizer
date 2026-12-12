"use client";

import type {
  FieldErrors,
  UseFormRegister,
  UseFormSetValue,
} from "react-hook-form";
import { Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  getModelsForProvider,
  PROVIDERS_BY_ID,
  PROVIDERS_CATALOG,
  QUALITY_REQUIREMENT_OPTIONS,
  TASK_TYPE_OPTIONS,
} from "@/config/providers";
import type { WorkloadFormValues } from "@/schemas/workload";
import type { ProviderId, WorkloadDataOrigin, WorkloadInput } from "@/types/workload";

interface WorkloadRowCardProps {
  index: number;
  totalCount: number;
  workload: WorkloadInput;
  dataOrigin: WorkloadDataOrigin;
  register: UseFormRegister<WorkloadFormValues>;
  setValue: UseFormSetValue<WorkloadFormValues>;
  errors?: FieldErrors<WorkloadFormValues["workloads"][number]>;
  onRemove: (index: number) => void;
  onUserEdit: () => void;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-xs font-medium text-red-600">
      {message}
    </p>
  );
}

export function WorkloadRowCard({
  index,
  totalCount,
  workload,
  dataOrigin,
  register,
  setValue,
  errors,
  onRemove,
  onUserEdit,
}: WorkloadRowCardProps) {
  const selectedProvider = (workload?.provider ?? "") as ProviderId | "";
  const availableModels = getModelsForProvider(selectedProvider);
  const providerMeta = selectedProvider
    ? PROVIDERS_BY_ID[selectedProvider]
    : undefined;

  const prefix = `workloads.${index}` as const;

  const numberFieldOptions = {
    setValueAs: (val: string) => {
      if (val === "" || val === null || val === undefined) return "";
      const num = Number(val);
      return Number.isNaN(num) ? val : num;
    },
    onChange: () => {
      onUserEdit();
    },
  };

  return (
    <Card className="border-slate-200 bg-white">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-slate-900 px-2 font-mono text-xs font-semibold text-white">
            #{index + 1}
          </span>
          <h3 className="text-sm font-semibold text-slate-900">
            {workload?.name?.trim() ? workload.name : "Untitled Workload"}
          </h3>
          {dataOrigin === "example" && (
            <Badge variant="amber">Example preset</Badge>
          )}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onRemove(index)}
          disabled={totalCount <= 1}
          aria-label={`Remove workload ${index + 1}`}
          title={
            totalCount <= 1
              ? "At least one workload entry is required"
              : "Remove this workload"
          }
          className="text-slate-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-40"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          <span>Remove</span>
        </Button>
      </CardHeader>

      <CardContent className="space-y-6 p-5 sm:p-6">
        {/* Row 1: Identity, Provider, Model */}
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <Label htmlFor={`${prefix}.name`}>
              Workload Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id={`${prefix}.name`}
              placeholder="e.g., Customer Support Chatbot"
              className="mt-1.5"
              hasError={Boolean(errors?.name)}
              aria-invalid={Boolean(errors?.name)}
              aria-describedby={errors?.name ? `${prefix}.name-error` : undefined}
              {...register(`${prefix}.name`, {
                onChange: () => onUserEdit(),
              })}
            />
            <FieldError
              id={`${prefix}.name-error`}
              message={errors?.name?.message}
            />
          </div>

          <div>
            <Label htmlFor={`${prefix}.provider`}>
              AI Provider <span className="text-red-500">*</span>
            </Label>
            <Select
              id={`${prefix}.provider`}
              className="mt-1.5"
              hasError={Boolean(errors?.provider)}
              aria-invalid={Boolean(errors?.provider)}
              aria-describedby={
                errors?.provider ? `${prefix}.provider-error` : undefined
              }
              {...register(`${prefix}.provider`, {
                onChange: () => {
                  setValue(`${prefix}.model`, "", {
                    shouldDirty: true,
                    shouldValidate: false,
                  });
                  onUserEdit();
                },
              })}
            >
              <option value="">Select provider...</option>
              {PROVIDERS_CATALOG.map((provider) => (
                <option key={provider.id} value={provider.id}>
                  {provider.label}
                </option>
              ))}
            </Select>
            <FieldError
              id={`${prefix}.provider-error`}
              message={errors?.provider?.message}
            />
          </div>

          <div>
            <Label htmlFor={`${prefix}.model`}>
              Current AI Model <span className="text-red-500">*</span>
            </Label>
            <Select
              id={`${prefix}.model`}
              className="mt-1.5"
              disabled={!selectedProvider}
              hasError={Boolean(errors?.model)}
              aria-invalid={Boolean(errors?.model)}
              aria-describedby={
                errors?.model ? `${prefix}.model-error` : undefined
              }
              {...register(`${prefix}.model`, {
                onChange: () => onUserEdit(),
              })}
            >
              <option value="">
                {selectedProvider
                  ? "Select model..."
                  : "Select a provider first"}
              </option>
              {availableModels.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.label}
                </option>
              ))}
            </Select>
            {providerMeta && !errors?.model && (
              <p className="mt-1.5 text-[11px] text-slate-500">
                {providerMeta.pricingStatusNote}
              </p>
            )}
            <FieldError
              id={`${prefix}.model-error`}
              message={errors?.model?.message}
            />
          </div>
        </div>

        {/* Row 2: Volume & Token Shape */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor={`${prefix}.monthlyRequests`}>
              Monthly Requests <span className="text-red-500">*</span>
            </Label>
            <Input
              id={`${prefix}.monthlyRequests`}
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              placeholder="e.g., 40000"
              className="mt-1.5 font-mono"
              hasError={Boolean(errors?.monthlyRequests)}
              aria-invalid={Boolean(errors?.monthlyRequests)}
              aria-describedby={
                errors?.monthlyRequests
                  ? `${prefix}.monthlyRequests-error`
                  : undefined
              }
              {...register(`${prefix}.monthlyRequests`, numberFieldOptions)}
            />
            <FieldError
              id={`${prefix}.monthlyRequests-error`}
              message={errors?.monthlyRequests?.message}
            />
          </div>

          <div>
            <Label htmlFor={`${prefix}.avgInputTokens`}>
              Avg Input Tokens / Req <span className="text-red-500">*</span>
            </Label>
            <Input
              id={`${prefix}.avgInputTokens`}
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              placeholder="e.g., 1200"
              className="mt-1.5 font-mono"
              hasError={Boolean(errors?.avgInputTokens)}
              aria-invalid={Boolean(errors?.avgInputTokens)}
              aria-describedby={
                errors?.avgInputTokens
                  ? `${prefix}.avgInputTokens-error`
                  : undefined
              }
              {...register(`${prefix}.avgInputTokens`, numberFieldOptions)}
            />
            <FieldError
              id={`${prefix}.avgInputTokens-error`}
              message={errors?.avgInputTokens?.message}
            />
          </div>

          <div>
            <Label htmlFor={`${prefix}.avgOutputTokens`}>
              Avg Output Tokens / Req <span className="text-red-500">*</span>
            </Label>
            <Input
              id={`${prefix}.avgOutputTokens`}
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              placeholder="e.g., 350"
              className="mt-1.5 font-mono"
              hasError={Boolean(errors?.avgOutputTokens)}
              aria-invalid={Boolean(errors?.avgOutputTokens)}
              aria-describedby={
                errors?.avgOutputTokens
                  ? `${prefix}.avgOutputTokens-error`
                  : undefined
              }
              {...register(`${prefix}.avgOutputTokens`, numberFieldOptions)}
            />
            <FieldError
              id={`${prefix}.avgOutputTokens-error`}
              message={errors?.avgOutputTokens?.message}
            />
          </div>
        </div>

        {/* Row 3: Task Type & Quality Requirement */}
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor={`${prefix}.taskType`}>
              Task Type <span className="text-red-500">*</span>
            </Label>
            <Select
              id={`${prefix}.taskType`}
              className="mt-1.5"
              hasError={Boolean(errors?.taskType)}
              aria-invalid={Boolean(errors?.taskType)}
              aria-describedby={
                errors?.taskType ? `${prefix}.taskType-error` : undefined
              }
              {...register(`${prefix}.taskType`, {
                onChange: () => onUserEdit(),
              })}
            >
              {TASK_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            <FieldError
              id={`${prefix}.taskType-error`}
              message={errors?.taskType?.message}
            />
          </div>

          <div>
            <Label htmlFor={`${prefix}.qualityRequirement`}>
              Quality Requirement <span className="text-red-500">*</span>
            </Label>
            <Select
              id={`${prefix}.qualityRequirement`}
              className="mt-1.5"
              hasError={Boolean(errors?.qualityRequirement)}
              aria-invalid={Boolean(errors?.qualityRequirement)}
              aria-describedby={
                errors?.qualityRequirement
                  ? `${prefix}.qualityRequirement-error`
                  : undefined
              }
              {...register(`${prefix}.qualityRequirement`, {
                onChange: () => onUserEdit(),
              })}
            >
              {QUALITY_REQUIREMENT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            <FieldError
              id={`${prefix}.qualityRequirement-error`}
              message={errors?.qualityRequirement?.message}
            />
          </div>
        </div>

        {/* Row 4: Optimization Signals */}
        <div className="grid gap-4 rounded-lg border border-slate-100 bg-slate-50/60 p-4 md:grid-cols-2">
          <div>
            <Label htmlFor={`${prefix}.repeatedInputPrefixPct`}>
              Repeated Input Prefix (0–100%)
            </Label>
            <div className="relative mt-1.5">
              <Input
                id={`${prefix}.repeatedInputPrefixPct`}
                type="number"
                min={0}
                max={100}
                step={1}
                inputMode="numeric"
                className="pr-9 font-mono"
                hasError={Boolean(errors?.repeatedInputPrefixPct)}
                aria-invalid={Boolean(errors?.repeatedInputPrefixPct)}
                aria-describedby={
                  errors?.repeatedInputPrefixPct
                    ? `${prefix}.repeatedInputPrefixPct-error`
                    : `${prefix}.repeatedInputPrefixPct-hint`
                }
                {...register(
                  `${prefix}.repeatedInputPrefixPct`,
                  numberFieldOptions
                )}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-500"
              >
                %
              </span>
            </div>
            <p
              id={`${prefix}.repeatedInputPrefixPct-hint`}
              className="mt-1.5 text-xs text-slate-500"
            >
              Share of input tokens reused across requests (prompt-caching signal).
            </p>
            <FieldError
              id={`${prefix}.repeatedInputPrefixPct-error`}
              message={errors?.repeatedInputPrefixPct?.message}
            />
          </div>

          <div>
            <Label htmlFor={`${prefix}.batchableRequestsPct`}>
              Requests That Can Wait Up to 24h (0–100%)
            </Label>
            <div className="relative mt-1.5">
              <Input
                id={`${prefix}.batchableRequestsPct`}
                type="number"
                min={0}
                max={100}
                step={1}
                inputMode="numeric"
                className="pr-9 font-mono"
                hasError={Boolean(errors?.batchableRequestsPct)}
                aria-invalid={Boolean(errors?.batchableRequestsPct)}
                aria-describedby={
                  errors?.batchableRequestsPct
                    ? `${prefix}.batchableRequestsPct-error`
                    : `${prefix}.batchableRequestsPct-hint`
                }
                {...register(
                  `${prefix}.batchableRequestsPct`,
                  numberFieldOptions
                )}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-500"
              >
                %
              </span>
            </div>
            <p
              id={`${prefix}.batchableRequestsPct-hint`}
              className="mt-1.5 text-xs text-slate-500"
            >
              Percentage of traffic that tolerates asynchronous batch processing.
            </p>
            <FieldError
              id={`${prefix}.batchableRequestsPct-error`}
              message={errors?.batchableRequestsPct?.message}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
