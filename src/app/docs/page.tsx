import Link from "next/link";
import { ArrowLeft, BookOpen, Database, Layers, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  PROVIDERS_CATALOG,
  QUALITY_REQUIREMENT_OPTIONS,
  TASK_TYPE_OPTIONS,
} from "@/config/providers";

export default function DocumentationPage() {
  return (
    <div className="py-10 sm:py-14">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Optimizer
            </Link>
          </Button>
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="default">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Platform Documentation</span>
            </Badge>
          </div>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            TokenWise Platform Documentation
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
            Technical reference for TokenWise&apos;s workload schema, Gemini AI
            extraction pipeline, verified pricing engine, cloud persistence, and
            read-only report sharing.
          </p>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2 text-teal-700">
              <Layers className="h-4 w-4" aria-hidden="true" />
              <CardTitle>Supported Providers &amp; Model Catalog</CardTitle>
            </div>
            <CardDescription>
              Model selection is driven by a centralized provider catalog and
              paired with a versioned pricing snapshot (v2026-12-14.2) for
              deterministic USD cost analysis.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {PROVIDERS_CATALOG.map((provider) => (
              <div
                key={provider.id}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <p className="text-sm font-semibold text-slate-900">
                  {provider.label}
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  {provider.shortDescription}
                </p>
                <p className="mt-2 font-mono text-[11px] text-slate-500">
                  {provider.models.length} configurable model entries
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 text-teal-700">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <CardTitle>Task Types &amp; Quality Tiers</CardTitle>
              </div>
              <CardDescription>
                Structured classification fields used to constrain model
                recommendations safely.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs text-slate-600">
              <div>
                <p className="font-semibold uppercase tracking-wide text-slate-800">
                  Task Types
                </p>
                <ul className="mt-2 space-y-1.5">
                  {TASK_TYPE_OPTIONS.map((t) => (
                    <li key={t.value}>
                      <span className="font-medium text-slate-900">
                        {t.label}:
                      </span>{" "}
                      {t.description}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="border-t border-slate-100 pt-3">
                <p className="font-semibold uppercase tracking-wide text-slate-800">
                  Quality Requirements
                </p>
                <ul className="mt-2 space-y-1.5">
                  {QUALITY_REQUIREMENT_OPTIONS.map((q) => (
                    <li key={q.value}>
                      <span className="font-medium text-slate-900">
                        {q.label}:
                      </span>{" "}
                      {q.description}
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 text-teal-700">
                <Database className="h-4 w-4" aria-hidden="true" />
                <CardTitle>Validation, Persistence &amp; Sharing</CardTitle>
              </div>
              <CardDescription>
                How TokenWise validates workloads, computes costs, and syncs
                across browser and Supabase cloud storage.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs leading-relaxed text-slate-600">
              <p>
                <strong className="text-slate-900">Zod Schema Validation:</strong>{" "}
                Enforces required workload names, valid provider/model pairs,
                positive monthly request counts, non-negative token counts, and
                0–100% bounds for caching and 24-hour batching percentages.
              </p>
              <p>
                <strong className="text-slate-900">Hydration-Safe Persistence:</strong>{" "}
                Workloads are stored under{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-slate-800">
                  tokenwise.workloads.v1
                </code>{" "}
                in{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-slate-800">
                  localStorage
                </code>
                . Stored payloads are restored after client mount and validated
                before use; malformed data is cleared cleanly without breaking
                rendering.
              </p>
              <p>
                <strong className="text-slate-900">AI Extraction Pipeline:</strong>{" "}
                Plain-English descriptions are sent to{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-slate-800">
                  POST /api/extract-workloads
                </code>{" "}
                (backed by Google Gemini 2.5 Flash on the server), strictly
                validated with Zod, and presented with field provenance for user
                confirmation before entering the form.
              </p>
              <p>
                <strong className="text-slate-900">Deterministic Cost Engine:</strong>{" "}
                Uses BigInt scaled decimal arithmetic (`10^-12` scale) over
                verified per-million token rates to compute baseline, caching,
                batching, and alternative model comparisons without LLM price
                guessing or double-counted savings.
              </p>
              <p>
                <strong className="text-slate-900">Cloud Workspaces &amp; Share Links:</strong>{" "}
                Authenticated users can import browser drafts into Supabase
                PostgreSQL (with Row Level Security) and generate cryptographic
                read-only share URLs backed by SHA-256 token hashes.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
