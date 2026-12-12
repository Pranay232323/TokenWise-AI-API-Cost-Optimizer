import Link from "next/link";
import { ArrowRight, CheckCircle2, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const PLATFORM_HIGHLIGHTS = [
  "6 major AI providers supported",
  "Caching & 24-hour batching signals",
  "Browser-persisted workload drafts",
] as const;

export function HeroSection() {
  return (
    <section
      id="overview"
      className="border-b border-slate-200/80 bg-white py-14 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <Badge variant="default" className="mb-5">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Workload Intake &amp; Optimization Foundation</span>
          </Badge>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-[2.75rem] lg:leading-[1.15]">
            Stop Overpaying for AI APIs.
          </h1>

          <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
            Analyze your LLM workloads, discover cheaper model alternatives, and
            understand how much your team could save.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button asChild size="lg">
              <Link href="/#optimizer">
                Analyze My AI Costs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/#how-it-works">Explore How It Works</Link>
            </Button>
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2.5 border-t border-slate-100 pt-6">
            {PLATFORM_HIGHLIGHTS.map((highlight) => (
              <li
                key={highlight}
                className="flex items-center gap-2 text-xs font-medium text-slate-600 sm:text-sm"
              >
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-teal-600"
                  aria-hidden="true"
                />
                <span>{highlight}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
