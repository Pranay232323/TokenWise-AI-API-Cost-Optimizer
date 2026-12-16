"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  ExternalLink,
  FolderKanban,
  Loader2,
  Share2,
  ShieldOff,
  UploadCloud,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loadWorkloadsFromStorage } from "@/lib/storage";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { workloadCollectionSchema } from "@/schemas/workload";
import type {
  CloudWorkspaceDetail,
  SharedReportMeta,
} from "@/types/workspace";
import type { WorkloadDataOrigin, WorkloadInput } from "@/types/workload";

interface CloudWorkspaceBarProps {
  currentWorkloads: WorkloadInput[];
  dataOrigin: WorkloadDataOrigin;
  hasHydrated: boolean;
  initialWorkspace?: CloudWorkspaceDetail | null;
  onClearLocalStorage: () => void;
  onWorkspaceLoaded?: (workspace: CloudWorkspaceDetail) => void;
}

function isBlankRow(w: WorkloadInput): boolean {
  return (
    !w.name.trim() &&
    !w.provider &&
    !w.model &&
    w.monthlyRequests === "" &&
    w.avgInputTokens === "" &&
    w.avgOutputTokens === ""
  );
}

export function CloudWorkspaceBar({
  currentWorkloads,
  dataOrigin,
  hasHydrated,
  initialWorkspace = null,
  onClearLocalStorage,
  onWorkspaceLoaded,
}: CloudWorkspaceBarProps) {
  const configured = isSupabaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(!configured);

  const [activeWorkspace, setActiveWorkspace] =
    useState<CloudWorkspaceDetail | null>(initialWorkspace);
  const [workspaceName, setWorkspaceName] = useState<string>(
    initialWorkspace?.name ?? ""
  );

  const [busyAction, setBusyAction] = useState<
    "save" | "update" | "import" | "share" | "revoke" | null
  >(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [importPromptDismissed, setImportPromptDismissed] = useState(false);

  const [shareOpen, setShareOpen] = useState(false);
  const [shareTitle, setShareTitle] = useState(initialWorkspace?.name ?? "");
  const [expiresInDays, setExpiresInDays] = useState<string>("30");
  const [shareLinks, setShareLinks] = useState<SharedReportMeta[]>([]);
  const [loadingShares, setLoadingShares] = useState(false);
  const [latestShareUrl, setLatestShareUrl] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    setActiveWorkspace(initialWorkspace);
    setWorkspaceName(initialWorkspace?.name ?? "");
    setShareTitle(initialWorkspace?.name ?? "");
    setLatestShareUrl(null);
  }, [initialWorkspace]);

  useEffect(() => {
    if (!configured) return;
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    let mounted = true;
    void supabase.auth
      .getUser()
      .then(({ data }) => {
        if (mounted) {
          setUser(data.user ?? null);
          setAuthReady(true);
        }
      })
      .catch(() => {
        if (mounted) {
          setUser(null);
          setAuthReady(true);
        }
      });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setUser(session?.user ?? null);
        setAuthReady(true);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [configured]);

  let hasSavedLocalDraft = false;
  if (hasHydrated && typeof window !== "undefined") {
    const stored = loadWorkloadsFromStorage();
    hasSavedLocalDraft = Boolean(
      stored.state &&
        stored.state.workloads.length > 0 &&
        stored.state.workloads.some((item) => !isBlankRow(item))
    );
  }

  const loadShareLinks = useCallback(async (workspaceId: string) => {
    setLoadingShares(true);
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/shares`);
      if (!response.ok) return;
      const json = (await response.json()) as { shares?: SharedReportMeta[] };
      setShareLinks(json.shares ?? []);
    } finally {
      setLoadingShares(false);
    }
  }, []);

  useEffect(() => {
    if (shareOpen && activeWorkspace && user) {
      void loadShareLinks(activeWorkspace.id);
    }
  }, [activeWorkspace, loadShareLinks, shareOpen, user]);

  function validateCurrentWorkloads() {
    const parsed = workloadCollectionSchema.safeParse({
      workloads: currentWorkloads,
    });
    if (!parsed.success) {
      setStatusMessage({
        type: "error",
        text:
          parsed.error.issues[0]?.message ??
          "Complete all required workload fields before saving to the cloud.",
      });
      return null;
    }
    return parsed.data.workloads;
  }

  async function handleSaveNewWorkspace() {
    setStatusMessage(null);
    const validWorkloads = validateCurrentWorkloads();
    if (!validWorkloads) return;

    const trimmedName =
      workspaceName.trim() || "TokenWise Cost Workspace";

    setBusyAction("save");
    try {
      const response = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          workloads: validWorkloads,
        }),
      });
      const json = (await response.json()) as {
        workspace?: CloudWorkspaceDetail;
        error?: { message?: string };
      };
      if (!response.ok || !json.workspace) {
        setStatusMessage({
          type: "error",
          text: json.error?.message ?? "Could not save workspace to cloud.",
        });
        return;
      }

      setActiveWorkspace(json.workspace);
      setWorkspaceName(json.workspace.name);
      setShareTitle(json.workspace.name);
      onWorkspaceLoaded?.(json.workspace);
      setStatusMessage({
        type: "success",
        text: `Saved "${json.workspace.name}" to your cloud account.`,
      });
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error while saving workspace.",
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleUpdateWorkspace() {
    if (!activeWorkspace) return;
    setStatusMessage(null);
    const validWorkloads = validateCurrentWorkloads();
    if (!validWorkloads) return;

    const trimmedName = workspaceName.trim() || activeWorkspace.name;

    setBusyAction("update");
    try {
      const response = await fetch(`/api/workspaces/${activeWorkspace.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          workloads: validWorkloads,
        }),
      });
      const json = (await response.json()) as {
        workspace?: CloudWorkspaceDetail;
        error?: { message?: string };
      };
      if (!response.ok || !json.workspace) {
        setStatusMessage({
          type: "error",
          text: json.error?.message ?? "Could not update workspace.",
        });
        return;
      }

      setActiveWorkspace(json.workspace);
      setWorkspaceName(json.workspace.name);
      setStatusMessage({
        type: "success",
        text: `Updated "${json.workspace.name}" in your cloud account.`,
      });
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error while updating workspace.",
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleImportLocalWorkloads() {
    setStatusMessage(null);
    const validWorkloads = validateCurrentWorkloads();
    if (!validWorkloads) return;

    const importName =
      workspaceName.trim() || "Imported Browser Workloads";

    setBusyAction("import");
    try {
      const response = await fetch("/api/workspaces/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: importName,
          workloads: validWorkloads,
        }),
      });
      const json = (await response.json()) as {
        workspace?: CloudWorkspaceDetail;
        duplicatePrevented?: boolean;
        error?: { message?: string };
      };
      if (!response.ok || !json.workspace) {
        setStatusMessage({
          type: "error",
          text:
            json.error?.message ??
            "Import failed. Your local browser draft was kept untouched.",
        });
        return;
      }

      // Only clear browser storage after confirmed server import
      onClearLocalStorage();
      setImportPromptDismissed(true);
      setActiveWorkspace(json.workspace);
      setWorkspaceName(json.workspace.name);
      setShareTitle(json.workspace.name);
      onWorkspaceLoaded?.(json.workspace);

      setStatusMessage({
        type: "success",
        text: json.duplicatePrevented
          ? `Found an existing matching cloud workspace ("${json.workspace.name}") and avoided creating a duplicate.`
          : `Imported local workloads into "${json.workspace.name}" and cleared local draft.`,
      });
    } catch {
      setStatusMessage({
        type: "error",
        text: "Import request failed. Local browser workloads remain safely stored.",
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleCreateShareLink() {
    if (!activeWorkspace) return;
    setStatusMessage(null);
    setBusyAction("share");
    try {
      const parsedDays =
        expiresInDays === "never" ? null : Number(expiresInDays);
      const response = await fetch(
        `/api/workspaces/${activeWorkspace.id}/shares`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reportTitle: shareTitle.trim() || activeWorkspace.name,
            expiresInDays: parsedDays,
          }),
        }
      );
      const json = (await response.json()) as {
        shareReport?: SharedReportMeta;
        sharePath?: string;
        error?: { message?: string };
      };

      if (!response.ok || !json.sharePath || !json.shareReport) {
        setStatusMessage({
          type: "error",
          text: json.error?.message ?? "Failed to create shareable report link.",
        });
        return;
      }

      const fullUrl =
        typeof window !== "undefined"
          ? `${window.location.origin}${json.sharePath}`
          : json.sharePath;

      setLatestShareUrl(fullUrl);
      setShareLinks((prev) => [json.shareReport!, ...prev]);
      setStatusMessage({
        type: "success",
        text: "Read-only share link created. Copy it now—raw tokens are not stored after generation.",
      });
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error while creating share link.",
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleRevokeShareLink(shareId: string) {
    if (!activeWorkspace) return;
    setBusyAction("revoke");
    try {
      const response = await fetch(
        `/api/workspaces/${activeWorkspace.id}/shares/${shareId}/revoke`,
        { method: "POST" }
      );
      const json = (await response.json()) as {
        shareReport?: SharedReportMeta;
        error?: { message?: string };
      };
      if (!response.ok || !json.shareReport) {
        setStatusMessage({
          type: "error",
          text: json.error?.message ?? "Unable to revoke share link.",
        });
        return;
      }

      setShareLinks((prev) =>
        prev.map((item) => (item.id === shareId ? json.shareReport! : item))
      );
      setStatusMessage({
        type: "success",
        text: "Share link revoked. Public access via that token is now disabled.",
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleCopyUrl() {
    if (!latestShareUrl || typeof navigator === "undefined") return;
    await navigator.clipboard.writeText(latestShareUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 1800);
  }

  if (!configured) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <Cloud className="h-4 w-4 text-slate-500" aria-hidden="true" />
          <span>
            Local browser persistence is active. Configure Supabase in{" "}
            <code className="rounded bg-slate-200/70 px-1 py-0.5 font-mono text-[11px]">
              .env.local
            </code>{" "}
            to enable cloud workspaces and shareable links.
          </span>
        </div>
        <Link
          href="/workspaces"
          className="font-medium text-teal-700 hover:text-teal-800"
        >
          Setup guide
        </Link>
      </div>
    );
  }

  if (!authReady) {
    return null;
  }

  if (!user) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-xs text-slate-700">
        <div className="flex items-center gap-2.5">
          <Cloud className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
          <span>
            Working locally in your browser. Sign in to save named workspaces
            to Supabase and generate read-only share links.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/auth/login?next=/">Sign in</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/auth/signup">Create account</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border border-teal-200 bg-teal-50/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-700">
          <Cloud className="h-4 w-4 text-teal-700" aria-hidden="true" />
          <span className="font-semibold text-slate-900">
            {activeWorkspace
              ? `Cloud Workspace: ${activeWorkspace.name}`
              : "Cloud Sync Ready"}
          </span>
          <span className="text-slate-500">({user.email})</span>
        </div>

        <Button asChild variant="ghost" size="sm">
          <Link href="/workspaces">
            <FolderKanban className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            All Workspaces
          </Link>
        </Button>
      </div>

      {!activeWorkspace &&
        hasSavedLocalDraft &&
        !importPromptDismissed &&
        dataOrigin === "user" && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
            <div className="flex items-center gap-2">
              <UploadCloud
                className="h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <span>
                Local browser workloads detected. Import them to your cloud
                account? Local data stays safe until import succeeds.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={handleImportLocalWorkloads}
                disabled={busyAction !== null}
              >
                {busyAction === "import" ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <UploadCloud className="mr-1.5 h-3.5 w-3.5" />
                )}
                Import Local Workloads
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setImportPromptDismissed(true)}
              >
                Keep Local Only
              </Button>
            </div>
          </div>
        )}

      <div className="flex flex-wrap items-center gap-2.5">
        <Input
          type="text"
          value={workspaceName}
          onChange={(e) => setWorkspaceName(e.target.value)}
          placeholder="Workspace name (e.g., Q4 Production Stack)"
          aria-label="Cloud workspace name"
          className="h-9 max-w-xs bg-white text-sm"
        />

        {activeWorkspace ? (
          <Button
            type="button"
            size="sm"
            onClick={handleUpdateWorkspace}
            disabled={busyAction !== null}
          >
            {busyAction === "update" ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <Cloud className="mr-1.5 h-3.5 w-3.5" />
            )}
            Update Workspace
          </Button>
        ) : null}

        <Button
          type="button"
          variant={activeWorkspace ? "outline" : "default"}
          size="sm"
          onClick={handleSaveNewWorkspace}
          disabled={busyAction !== null}
        >
          {busyAction === "save" ? (
            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
          ) : (
            <Cloud className="mr-1.5 h-3.5 w-3.5" />
          )}
          {activeWorkspace ? "Save as New Copy" : "Save Workspace to Cloud"}
        </Button>

        {activeWorkspace && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShareOpen((prev) => !prev)}
          >
            <Share2 className="mr-1.5 h-3.5 w-3.5 text-teal-700" />
            Share Report
          </Button>
        )}
      </div>

      {statusMessage && (
        <div
          role={statusMessage.type === "error" ? "alert" : "status"}
          className={
            statusMessage.type === "success"
              ? "flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900"
              : "flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
          }
        >
          {statusMessage.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {shareOpen && activeWorkspace && (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Share Read-Only Cost Report
              </h3>
              <p className="text-xs text-slate-500">
                Recipients can view workload costs and charts without signing in,
                but cannot edit your workspace or see account details.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Input
              type="text"
              value={shareTitle}
              onChange={(e) => setShareTitle(e.target.value)}
              placeholder="Report title"
              aria-label="Shareable report title"
              className="h-9 max-w-xs text-sm"
            />

            <select
              value={expiresInDays}
              onChange={(e) => setExpiresInDays(e.target.value)}
              aria-label="Share link expiration"
              className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
            >
              <option value="7">Expires in 7 days</option>
              <option value="30">Expires in 30 days</option>
              <option value="90">Expires in 90 days</option>
              <option value="never">No expiry</option>
            </select>

            <Button
              type="button"
              size="sm"
              onClick={handleCreateShareLink}
              disabled={busyAction !== null}
            >
              {busyAction === "share" ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <Share2 className="mr-1.5 h-3.5 w-3.5" />
              )}
              Generate Share Link
            </Button>
          </div>

          {latestShareUrl && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-teal-200 bg-teal-50 px-3 py-2 text-xs">
              <span className="truncate font-mono text-teal-900">
                {latestShareUrl}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopyUrl}
                >
                  {copiedUrl ? (
                    <Check className="mr-1 h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="mr-1 h-3.5 w-3.5" />
                  )}
                  {copiedUrl ? "Copied" : "Copy Link"}
                </Button>
                <Button asChild variant="ghost" size="sm">
                  <Link href={latestShareUrl} target="_blank">
                    <ExternalLink className="mr-1 h-3.5 w-3.5" />
                    Open
                  </Link>
                </Button>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Existing Share Links
            </p>
            {loadingShares ? (
              <p className="text-xs text-slate-500">Loading share links...</p>
            ) : shareLinks.length === 0 ? (
              <p className="text-xs text-slate-500">
                No share links generated for this workspace yet.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-md border border-slate-100">
                {shareLinks.map((share) => {
                  const isRevoked = Boolean(share.revokedAt);
                  const isExpired =
                    !isRevoked &&
                    share.expiresAt !== null &&
                    new Date(share.expiresAt).getTime() <= Date.now();
                  return (
                    <li
                      key={share.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                    >
                      <div className="space-y-0.5">
                        <p className="font-medium text-slate-800">
                          {share.reportTitle}{" "}
                          <span className="font-mono text-[11px] text-slate-500">
                            ({share.tokenPrefix}...)
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Catalog {share.catalogVersion} · Created{" "}
                          {new Date(share.createdAt).toLocaleDateString()}
                          {share.expiresAt
                            ? ` · Expires ${new Date(
                                share.expiresAt
                              ).toLocaleDateString()}`
                            : " · No expiry"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {isRevoked ? (
                          <span className="rounded bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700">
                            Revoked
                          </span>
                        ) : isExpired ? (
                          <span className="rounded bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                            Expired
                          </span>
                        ) : (
                          <>
                            <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                              Active
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRevokeShareLink(share.id)}
                              disabled={busyAction !== null}
                              className="h-7 text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                            >
                              <ShieldOff className="mr-1 h-3 w-3" />
                              Revoke
                            </Button>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
