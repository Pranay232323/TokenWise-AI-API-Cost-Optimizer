"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  Mail,
  PhoneCall,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { CostEngineWorkloadInput } from "@/lib/calculator/cost-engine";
import { formatUsd } from "@/lib/calculator/precision";

interface LeadCaptureCardProps {
  workloads: CostEngineWorkloadInput[];
  monthlySavingsUsd: number | null;
}

export function LeadCaptureCard({
  workloads,
  monthlySavingsUsd,
}: LeadCaptureCardProps) {
  const isHighSavings =
    monthlySavingsUsd !== null && monthlySavingsUsd >= 1000;
  const isLowSavings =
    monthlySavingsUsd !== null && monthlySavingsUsd < 50;

  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState<string>("");
  const [reportTitle, setReportTitle] = useState(
    "TokenWise AI Cost Optimization Report"
  );
  const [wantsMeterlineCall, setWantsMeterlineCall] = useState(isHighSavings);
  const [wantsPriceDropAlerts, setWantsPriceDropAlerts] =
    useState(isLowSavings);

  useEffect(() => {
    setWantsMeterlineCall(isHighSavings);
  }, [isHighSavings]);

  useEffect(() => {
    setWantsPriceDropAlerts(isLowSavings);
  }, [isLowSavings]);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<{
    shareUrl: string;
    emailStatus: "sent" | "not_configured" | "failed";
  } | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setResult(null);

    if (!email.trim()) {
      setErrorMessage("Enter your email address to save and receive the report link.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/leads/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          companyName: companyName.trim(),
          role: role.trim(),
          monthlySpendBand: monthlySpendBand || null,
          reportTitle: reportTitle.trim() || "TokenWise AI Cost Optimization Report",
          wantsMeterlineCall,
          wantsPriceDropAlerts,
          workloads,
        }),
      });

      const json = (await response.json()) as {
        sharePath?: string;
        emailStatus?: "sent" | "not_configured" | "failed";
        error?: { message?: string };
      };

      if (!response.ok || !json.sharePath) {
        setErrorMessage(
          json.error?.message ?? "Unable to save this report right now."
        );
        return;
      }

      const shareUrl =
        typeof window !== "undefined"
          ? `${window.location.origin}${json.sharePath}`
          : json.sharePath;

      setResult({
        shareUrl,
        emailStatus: json.emailStatus ?? "not_configured",
      });
    } catch {
      setErrorMessage("Network error while saving your report.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopy() {
    if (!result || typeof navigator === "undefined") return;
    await navigator.clipboard.writeText(result.shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <Card id="lead-capture-card" className="border-slate-200 bg-white">
      <CardHeader className="border-b border-slate-100 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {isHighSavings ? (
              <PhoneCall className="h-4 w-4 text-teal-700" aria-hidden="true" />
            ) : isLowSavings ? (
              <Bell className="h-4 w-4 text-teal-700" aria-hidden="true" />
            ) : (
              <Mail className="h-4 w-4 text-teal-700" aria-hidden="true" />
            )}
            <CardTitle className="text-base">
              {isHighSavings
                ? "Save Report & Capture Meterline Savings"
                : isLowSavings
                  ? "Save Report & Get Price-Drop Alerts"
                  : "Save & Share This Report (No Login Required)"}
            </CardTitle>
          </div>
          <Badge variant="outline">Zero Login Required</Badge>
        </div>
        <CardDescription className="mt-1">
          {isHighSavings && monthlySavingsUsd !== null
            ? `With ${formatUsd(monthlySavingsUsd)}/mo in potential savings, enter your email to generate a public share link and optionally book a Meterline capacity walkthrough.`
            : isLowSavings
              ? "Your stack is already efficient (< $50/mo headroom). Save a read-only link or subscribe to price-drop alerts when model rates change."
              : "Enter your email to persist this report snapshot to Supabase, receive a shareable public URL (email/company stripped), and share it with your team."}
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-5">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {result && (
            <div
              role="status"
              className="space-y-2.5 rounded-lg border border-teal-200 bg-teal-50/70 p-4 text-xs text-teal-950"
            >
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                <div>
                  <p className="font-semibold">
                    Public report created (email &amp; company stripped from public URL)
                  </p>
                  <p className="mt-0.5 text-teal-900">
                    {result.emailStatus === "sent"
                      ? `Email link delivered to ${email}.`
                      : "Saved in Supabase. Copy your public share link below (add RESEND_API_KEY in env to enable outbound email delivery)."}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-teal-200 bg-white px-3 py-2">
                <span className="truncate font-mono text-[11px] text-slate-800">
                  {result.shareUrl}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCopy}
                  >
                    {copied ? (
                      <Check className="mr-1 h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="mr-1 h-3.5 w-3.5" />
                    )}
                    {copied ? "Copied" : "Copy Link"}
                  </Button>
                  <Button asChild size="sm">
                    <Link href={result.shareUrl} target="_blank">
                      <ExternalLink className="mr-1 h-3.5 w-3.5" />
                      View Report
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="lead-email">
                Work Email <span className="text-rose-600">*</span>
              </Label>
              <Input
                id="lead-email"
                type="email"
                placeholder="founder@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lead-company">Company (Optional)</Label>
              <Input
                id="lead-company"
                type="text"
                placeholder="Acme AI"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lead-role">Role (Optional)</Label>
              <Input
                id="lead-role"
                type="text"
                placeholder="CTO / Lead Engineer"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lead-spend-band">Monthly Spend Band</Label>
              <select
                id="lead-spend-band"
                value={monthlySpendBand}
                onChange={(e) => setMonthlySpendBand(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">Prefer not to say</option>
                <option value="under_500">Under $500 / mo</option>
                <option value="500_to_2000">$500 – $2,000 / mo</option>
                <option value="2000_to_10000">$2,000 – $10,000 / mo</option>
                <option value="over_10000">$10,000+ / mo</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-3">
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsMeterlineCall}
                  onChange={(e) => setWantsMeterlineCall(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                />
                <span>Offer me a Meterline capacity &amp; routing call</span>
              </label>

              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsPriceDropAlerts}
                  onChange={(e) => setWantsPriceDropAlerts(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                />
                <span>Tell me when prices drop for my stack</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Input
                type="text"
                aria-label="Report title"
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                className="h-9 w-56 text-xs"
              />
              <Button type="submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Mail className="mr-1.5 h-4 w-4" />
                    Save &amp; Generate Share Link
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
