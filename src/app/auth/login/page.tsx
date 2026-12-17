import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import { LoginForm } from "@/components/auth/LoginForm";
import {
  isSupabaseConfigured,
  sanitizeRedirectPath,
} from "@/lib/supabase/config";
import { getAuthenticatedUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface LoginPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const rawNext = typeof params.next === "string" ? params.next : "/workspaces";
  const nextPath = sanitizeRedirectPath(rawNext);

  if (isSupabaseConfigured()) {
    const { user } = await getAuthenticatedUser();
    if (user) {
      redirect(nextPath);
    }
  }

  const authError =
    params.error === "auth_callback_failed"
      ? "Email verification link could not be verified or has expired. Try signing in or request a new reset email."
      : undefined;

  const confirmedMessage =
    params.confirmed === "1"
      ? "Email confirmed. You can now sign in to your TokenWise account."
      : undefined;

  return (
    <AuthFormCard
      title="Sign in to TokenWise"
      subtitle="Save cloud workspaces and share read-only cost reports"
      footer={
        <>
          Need a TokenWise account?{" "}
          <Link
            href="/auth/signup"
            className="font-semibold text-teal-700 hover:text-teal-800"
          >
            Create one
          </Link>
        </>
      }
    >
      <LoginForm
        nextPath={nextPath}
        initialError={authError}
        initialMessage={confirmedMessage}
      />
    </AuthFormCard>
  );
}
