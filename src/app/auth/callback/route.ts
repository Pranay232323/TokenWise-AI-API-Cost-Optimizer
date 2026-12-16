import { NextResponse } from "next/server";
import {
  getSafeSiteOrigin,
  sanitizeRedirectPath,
} from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const nextPath = sanitizeRedirectPath(searchParams.get("next"));
  const safeOrigin = getSafeSiteOrigin(origin);

  if (!code) {
    return NextResponse.redirect(
      `${safeOrigin}/auth/login?error=missing_auth_code`
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.redirect(
      `${safeOrigin}/auth/login?error=supabase_not_configured`
    );
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(
      `${safeOrigin}/auth/login?error=auth_callback_failed`
    );
  }

  return NextResponse.redirect(`${safeOrigin}${nextPath}`);
}
