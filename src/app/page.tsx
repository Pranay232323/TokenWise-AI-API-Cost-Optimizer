import { HeroSection } from "@/components/sections/HeroSection";
import { HowItWorksSection } from "@/components/sections/HowItWorksSection";
import { OptimizerWorkspace } from "@/components/workload/OptimizerWorkspace";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { getUserWorkspaceById } from "@/lib/workspaces/service";
import type { CloudWorkspaceDetail } from "@/types/workspace";

interface HomePageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  let initialCloudWorkspace: CloudWorkspaceDetail | null = null;

  if (searchParams && isSupabaseConfigured()) {
    const params = await searchParams;
    const workspaceId =
      typeof params.workspace === "string" ? params.workspace : null;
    if (workspaceId) {
      const { supabase, user } = await getAuthenticatedUser();
      if (supabase && user) {
        try {
          initialCloudWorkspace = await getUserWorkspaceById(
            supabase,
            user.id,
            workspaceId
          );
        } catch {
          initialCloudWorkspace = null;
        }
      }
    }
  }

  return (
    <>
      <HeroSection />
      <OptimizerWorkspace initialCloudWorkspace={initialCloudWorkspace} />
      <HowItWorksSection />
    </>
  );
}
