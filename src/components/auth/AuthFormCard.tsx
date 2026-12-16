import type { ReactNode } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Layers } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/config";

interface AuthFormCardProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthFormCard({
  title,
  subtitle,
  children,
  footer,
}: AuthFormCardProps) {
  const configured = isSupabaseConfigured();

  return (
    <section className="mx-auto max-w-md px-4 py-12 sm:px-6 lg:py-16">
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Optimizer
        </Link>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-600 text-white">
            <Layers className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              {title}
            </h1>
            <p className="text-xs text-slate-500">{subtitle}</p>
          </div>
        </div>

        {!configured && (
          <div
            role="status"
            className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div className="space-y-1">
                <p className="font-semibold">Supabase is not connected yet</p>
                <p className="leading-relaxed text-amber-800">
                  Add{" "}
                  <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
                    NEXT_PUBLIC_SUPABASE_URL
                  </code>{" "}
                  and{" "}
                  <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
                    NEXT_PUBLIC_SUPABASE_ANON_KEY
                  </code>{" "}
                  to <code className="font-mono text-[11px]">.env.local</code>{" "}
                  to activate cloud accounts and shareable links. You can
                  continue using TokenWise locally in your browser without
                  signing in.
                </p>
              </div>
            </div>
          </div>
        )}

        {children}

        {footer && (
          <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
            {footer}
          </div>
        )}
      </div>
    </section>
  );
}
