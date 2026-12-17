"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { FolderKanban, LogIn, LogOut, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

interface AuthAccountMenuProps {
  compact?: boolean;
  onAction?: () => void;
}

export function AuthAccountMenu({
  compact = false,
  onAction,
}: AuthAccountMenuProps) {
  const configured = isSupabaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(configured);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!configured) {
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;

    void supabase.auth
      .getUser()
      .then(({ data }) => {
        if (active) {
          setUser(data.user ?? null);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
          setLoading(false);
        }
      });

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (active) {
          setUser(session?.user ?? null);
          setLoading(false);
        }
      }
    );

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [configured]);

  async function handleSignOut() {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    setSigningOut(true);
    try {
      await supabase.auth.signOut();
      setUser(null);
      onAction?.();
      window.location.assign("/");
    } finally {
      setSigningOut(false);
    }
  }

  if (!configured) {
    return (
      <Link
        href="/auth/login"
        onClick={onAction}
        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900"
        title="Cloud accounts require Supabase configuration in .env.local"
      >
        <LogIn className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
        <span>Cloud Setup</span>
      </Link>
    );
  }

  if (loading) {
    return (
      <span
        className="inline-flex h-8 w-24 animate-pulse rounded-md bg-slate-100"
        aria-label="Checking session"
      />
    );
  }

  if (user) {
    return (
      <div
        className={
          compact
            ? "flex flex-col gap-2"
            : "flex items-center gap-2"
        }
      >
        <Link
          href="/workspaces"
          prefetch={false}
          onClick={onAction}
          className="inline-flex items-center gap-1.5 rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-xs font-medium text-teal-800 transition-colors hover:bg-teal-100"
        >
          <UserCheck className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
          <span className="max-w-[140px] truncate">
            {user.email ?? "Signed in"}
          </span>
        </Link>

        <Button asChild variant="outline" size="sm">
          <Link href="/workspaces" prefetch={false} onClick={onAction}>
            <FolderKanban className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Saved
          </Link>
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleSignOut}
          disabled={signingOut}
          className="text-slate-600 hover:text-slate-900"
        >
          <LogOut className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
          {signingOut ? "Signing out..." : "Sign out"}
        </Button>
      </div>
    );
  }

  return (
    <div
      className={
        compact
          ? "flex flex-col gap-2"
          : "flex items-center gap-2"
      }
    >
      <Button asChild variant="ghost" size="sm">
        <Link href="/auth/login" onClick={onAction}>
          Sign in
        </Link>
      </Button>
      <Button asChild variant="outline" size="sm">
        <Link href="/auth/signup" onClick={onAction}>
          Create account
        </Link>
      </Button>
    </div>
  );
}
