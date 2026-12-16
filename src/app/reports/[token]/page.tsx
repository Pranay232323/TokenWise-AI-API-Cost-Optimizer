import { PublicSharedReportView } from "@/components/reports/PublicSharedReportView";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPublicSharedReportByToken } from "@/lib/workspaces/service";
import type { PublicSharedReportResult } from "@/types/workspace";

export const dynamic = "force-dynamic";

interface SharedReportPageProps {
  params: Promise<{ token: string }>;
}

export default async function SharedReportPage({
  params,
}: SharedReportPageProps) {
  const { token } = await params;
  const configured = isSupabaseConfigured();

  if (!configured) {
    return (
      <PublicSharedReportView
        configured={false}
        result={{ status: "not_found" }}
      />
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return (
      <PublicSharedReportView
        configured={false}
        result={{ status: "not_found" }}
      />
    );
  }

  let result: PublicSharedReportResult = { status: "not_found" };
  try {
    result = await getPublicSharedReportByToken(supabase, token);
  } catch {
    result = { status: "not_found" };
  }

  return <PublicSharedReportView configured result={result} />;
}
