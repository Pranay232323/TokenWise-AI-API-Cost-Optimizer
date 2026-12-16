import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WorkspacesListClient } from "@/components/workspaces/WorkspacesListClient";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { listUserWorkspaces } from "@/lib/workspaces/service";
import type { CloudWorkspaceSummary } from "@/types/workspace";

export const dynamic = "force-dynamic";

export default async function WorkspacesPage() {
  if (!isSupabaseConfigured()) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div className="space-y-3">
              <h1 className="text-lg font-semibold">
                Supabase Setup Required for Cloud Workspaces
              </h1>
              <p className="leading-relaxed text-amber-900">
                TokenWise cloud workspaces and shareable reports use Supabase
                PostgreSQL + Auth. Set{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">
                  NEXT_PUBLIC_SUPABASE_URL
                </code>{" "}
                and{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">
                  NEXT_PUBLIC_SUPABASE_ANON_KEY
                </code>{" "}
                in <code className="font-mono text-xs">.env.local</code> and
                apply the SQL migration in{" "}
                <code className="font-mono text-xs">
                  supabase/migrations/202612160001_initial_schema.sql
                </code>
                .
              </p>
              <Button asChild variant="outline" size="sm">
                <Link href="/">
                  <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                  Continue Using Local Browser Optimizer
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const { supabase, user } = await getAuthenticatedUser();
  if (!supabase || !user) {
    redirect("/auth/login?next=/workspaces");
  }

  let workspaces: CloudWorkspaceSummary[] = [];
  let loadError: string | null = null;
  try {
    workspaces = await listUserWorkspaces(supabase, user.id);
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : "Unable to load cloud workspaces. Ensure the Supabase SQL migration has been applied.";
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {loadError ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-900">
          <h1 className="font-semibold">Unable to Load Cloud Workspaces</h1>
          <p className="mt-1">{loadError}</p>
        </div>
      ) : (
        <WorkspacesListClient
          initialWorkspaces={workspaces}
          userEmail={user.email ?? null}
        />
      )}
    </section>
  );
}
