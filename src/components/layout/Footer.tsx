import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div>
          <p className="text-sm font-semibold text-slate-900">TokenWise</p>
          <p className="text-xs text-slate-500">
            Understand your AI spending. Optimize every token.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-6 text-xs text-slate-500">
          <Link href="/#overview" className="hover:text-slate-900">
            Overview
          </Link>
          <Link href="/#optimizer" className="hover:text-slate-900">
            Workload Optimizer
          </Link>
          <Link href="/docs" className="hover:text-slate-900">
            Documentation
          </Link>
          <span>AI Workload Extraction Active</span>
        </div>
      </div>
    </footer>
  );
}
