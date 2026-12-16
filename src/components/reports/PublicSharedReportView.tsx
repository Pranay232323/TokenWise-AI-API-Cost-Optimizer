import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  FileSpreadsheet,
  Lock,
  ShieldAlert,
} from "lucide-react";
import { ResultsDashboard } from "@/components/dashboard/ResultsDashboard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PROVIDERS_BY_ID } from "@/config/providers";
import type { PublicSharedReportResult } from "@/types/workspace";

interface PublicSharedReportViewProps {
  result: PublicSharedReportResult;
  configured: boolean;
}

export function PublicSharedReportView({
  result,
  configured,
}: PublicSharedReportViewProps) {
  if (!configured) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <h1 className="text-lg font-semibold">
                Shared Reports Unavailable
              </h1>
              <p className="mt-1 leading-relaxed text-amber-900">
                Supabase environment variables are not configured on this
                server, so shared report lookup is currently inactive.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-4">
                <Link href="/">Return to TokenWise</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (result.status !== "valid") {
    const title =
      result.status === "revoked"
        ? "This shared report link was revoked"
        : result.status === "expired"
          ? "This shared report link has expired"
          : "Shared report not found";

    const description =
      result.status === "revoked"
        ? "The workspace owner revoked public access to this report link."
        : result.status === "expired"
          ? "The expiration window for this read-only report link has passed."
          : "This link may be incorrect, mistyped, or no longer available.";

    return (
      <section className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900">
            {title}
          </h1>
          <p className="mt-2 text-sm text-slate-600">{description}</p>
          <div className="mt-6">
            <Button asChild variant="outline">
              <Link href="/">Open TokenWise Optimizer</Link>
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="gap-1">
                <Lock className="h-3 w-3 text-teal-700" aria-hidden="true" />
                Read-Only Cost Estimate
              </Badge>
              <Badge variant="secondary">
                Catalog v{result.catalogVersion}
              </Badge>
            </div>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
              {result.reportTitle}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Public read-only snapshot shared via TokenWise. Calculations run
              deterministically using verified model pricing data—never an LLM.
            </p>
          </div>

          <div className="space-y-1 text-right text-xs text-slate-500">
            <p className="flex items-center justify-end gap-1.5">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              Generated {new Date(result.createdAt).toLocaleDateString()}
            </p>
            <p>
              Snapshot catalog verified: {result.catalogVerifiedDate}
            </p>
            {result.expiresAt && (
              <p>
                Expires {new Date(result.expiresAt).toLocaleDateString()}
              </p>
            )}
          </div>
        </div>

        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            Workloads Included ({result.workloads.length})
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {result.workloads.map((item) => {
              const providerName = item.provider
                ? PROVIDERS_BY_ID[item.provider]?.label ?? item.provider
                : "Unspecified";
              return (
                <div
                  key={item.id}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs"
                >
                  <p className="font-semibold text-slate-900">{item.name}</p>
                  <p className="mt-0.5 text-slate-600">
                    {providerName} · {item.model}
                  </p>
                  <p className="mt-0.5 text-slate-500">
                    {Number(item.monthlyRequests).toLocaleString()} req/mo ·{" "}
                    {Number(item.avgInputTokens).toLocaleString()} in /{" "}
                    {Number(item.avgOutputTokens).toLocaleString()} out
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <ResultsDashboard
        workloads={result.workloads}
        readOnly
        savedCatalogVersion={result.catalogVersion}
        savedCatalogVerifiedDate={result.catalogVerifiedDate}
      />
    </section>
  );
}
