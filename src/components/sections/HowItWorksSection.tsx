import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const STEPS = [
  {
    step: "01",
    title: "Define or Extract Workloads",
    status: "Available Now",
    statusVariant: "default" as const,
    description:
      "Enter production workloads manually or extract them from plain English with Gemini AI, complete with provenance badges and missing-field review.",
  },
  {
    step: "02",
    title: "Calculate & Optimize Spend",
    status: "Available Now",
    statusVariant: "default" as const,
    description:
      "Evaluate monthly and annual USD costs deterministically against verified official provider pricing, prompt caching, batching, and alternative models.",
  },
  {
    step: "03",
    title: "Visualize & Compare Results",
    status: "Available Now",
    statusVariant: "default" as const,
    description:
      "Explore interactive spending distribution, input/output split, provider comparisons, and non-double-counted optimization opportunities.",
  },
] as const;

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            How TokenWise Works
          </p>
          <h2 className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            From raw workload metrics to actionable optimization
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Understand your AI spending. Optimize every token. Each stage builds
            on verified workload telemetry rather than guesswork.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {STEPS.map((item) => (
            <Card key={item.step} className="flex flex-col justify-between">
              <CardHeader className="pb-3">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-teal-700">
                    STEP {item.step}
                  </span>
                  <Badge variant={item.statusVariant}>{item.status}</Badge>
                </div>
                <CardTitle>{item.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
