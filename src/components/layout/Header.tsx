"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, Sparkles, X } from "lucide-react";
import { AuthAccountMenu } from "@/components/auth/AuthAccountMenu";
import { Button } from "@/components/ui/button";

const NAV_LINKS = [
  { href: "/#overview", label: "Overview" },
  { href: "/#optimizer", label: "Optimizer" },
  { href: "/#results-dashboard", label: "Dashboard" },
  { href: "/workspaces", label: "Workspaces" },
  { href: "/docs", label: "Documentation" },
] as const;

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white shadow-sm">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="flex flex-col">
            <span className="text-base font-bold tracking-tight text-slate-900 leading-none">
              TokenWise
            </span>
            <span className="hidden text-[11px] font-medium text-slate-500 sm:block mt-0.5">
              AI API Cost Optimizer
            </span>
          </div>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-5 lg:flex xl:gap-7"
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              prefetch={item.href === "/workspaces" ? false : undefined}
              className="whitespace-nowrap text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          <AuthAccountMenu />
          <Button asChild size="sm">
            <Link href="/#optimizer">Start Optimizing</Link>
          </Button>
        </div>

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation"
          aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
        >
          {mobileMenuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileMenuOpen && (
        <div
          id="mobile-navigation"
          className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-3">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                prefetch={item.href === "/workspaces" ? false : undefined}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
              >
                {item.label}
              </Link>
            ))}
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <AuthAccountMenu
                compact
                onAction={() => setMobileMenuOpen(false)}
              />
              <Button asChild className="w-full">
                <Link
                  href="/#optimizer"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Start Optimizing
                </Link>
              </Button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
