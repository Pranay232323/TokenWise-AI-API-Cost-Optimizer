"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  Calendar,
  FolderKanban,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CloudWorkspaceSummary } from "@/types/workspace";

interface WorkspacesListClientProps {
  initialWorkspaces: CloudWorkspaceSummary[];
  userEmail: string | null;
}

export function WorkspacesListClient({
  initialWorkspaces,
  userEmail,
}: WorkspacesListClientProps) {
  const [workspaces, setWorkspaces] =
    useState<CloudWorkspaceSummary[]>(initialWorkspaces);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleDelete(workspaceId: string) {
    setErrorMessage(null);
    setDeletingId(workspaceId);
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}`, {
        method: "DELETE",
      });
      const json = (await response.json()) as {
        error?: { message?: string };
      };
      if (!response.ok) {
        setErrorMessage(json.error?.message ?? "Unable to delete workspace.");
        return;
      }

      setWorkspaces((prev) => prev.filter((item) => item.id !== workspaceId));
      setConfirmDeleteId(null);
    } catch {
      setErrorMessage("Network error while deleting workspace.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Cloud Workspaces
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Saved AI Cost Workspaces
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Signed in as <span className="font-medium">{userEmail}</span>. Open
            any workspace to update workloads or manage read-only share links.
          </p>
        </div>

        <Button asChild>
          <Link href="/#optimizer">
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            New Workspace
          </Link>
        </Button>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {workspaces.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-10 text-center">
          <FolderKanban
            className="mx-auto h-9 w-9 text-slate-400"
            aria-hidden="true"
          />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            No saved cloud workspaces yet
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            Configure workloads in the optimizer (or import an existing browser
            draft) and save it to access your cost breakdowns anywhere.
          </p>
          <Button asChild className="mt-5">
            <Link href="/#optimizer">Open Cost Optimizer</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {workspaces.map((workspace) => {
            const isConfirming = confirmDeleteId === workspace.id;
            const isDeleting = deletingId === workspace.id;

            return (
              <div
                key={workspace.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-semibold text-slate-900">
                      {workspace.name}
                    </h2>
                    <span className="shrink-0 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-800">
                      {workspace.workloadCount} workload
                      {workspace.workloadCount === 1 ? "" : "s"}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1 text-xs text-slate-500">
                    <p className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      Updated{" "}
                      {new Date(workspace.updatedAt).toLocaleDateString()}
                    </p>
                    <p>
                      Catalog {workspace.catalogVersion} (verified{" "}
                      {workspace.lastVerifiedDate})
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <Button asChild size="sm">
                    <Link href={`/?workspace=${workspace.id}#optimizer`}>
                      Open Workspace
                      <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
                    </Link>
                  </Button>

                  {isConfirming ? (
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setConfirmDeleteId(null)}
                        disabled={isDeleting}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleDelete(workspace.id)}
                        disabled={isDeleting}
                        className="bg-rose-600 text-white hover:bg-rose-700"
                      >
                        {isDeleting ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          "Confirm"
                        )}
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmDeleteId(workspace.id)}
                      className="text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
