import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const STEPS = [
  {
    step: "01",
    title: "Define Your AI Workloads",
    status: "Available Now",
    statusVariant: "default" as const,
    description:
      "Capture each production use case with provider, model, request volume, token shape, quality tolerance, prompt-prefix repetition, and batching flexibility.",
  },
  {
    step: "02",
    title: "Extract & Benchmark Spend",
    status: "Coming Next",
    statusVariant: "secondary" as const,
    description:
      "Parse plain-English architecture notes into structured workloads and evaluate costs against verified provider pricing, caching, routing, and batch tiers.",
  },
  {
    step: "03",
    title: "Generate Shareable Reports",
    status: "Planned",
    statusVariant: "secondary" as const,
    description:
      "Export transparent cost breakdowns and model migration plans with persistent report links for engineering and finance stakeholders.",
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
