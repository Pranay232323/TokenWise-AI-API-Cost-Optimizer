import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function sanitizeRedirectPath(rawNext: string | null): string {
  if (!rawNext) return "/workspaces";
  if (!rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/workspaces";
  }
  return rawNext;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const nextPath = sanitizeRedirectPath(searchParams.get("next"));

  if (!code) {
    return NextResponse.redirect(
      `${origin}/auth/login?error=missing_auth_code`
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.redirect(
      `${origin}/auth/login?error=supabase_not_configured`
    );
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(
      `${origin}/auth/login?error=auth_callback_failed`
    );
  }

  const forwardedHost = request.headers.get("x-forwarded-host");
  const isLocal = process.env.NODE_ENV === "development";

  if (!isLocal && forwardedHost) {
    return NextResponse.redirect(`https://${forwardedHost}${nextPath}`);
  }

  return NextResponse.redirect(`${origin}${nextPath}`);
}
