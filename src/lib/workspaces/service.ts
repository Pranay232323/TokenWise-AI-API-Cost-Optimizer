import type { SupabaseClient } from "@supabase/supabase-js";
import { PRICING_CATALOG_METADATA } from "@/config/pricing-catalog";
import {
  generateShareToken,
  getShareTokenPrefix,
  hashShareToken,
  isShareTokenFormatValid,
} from "@/lib/security/share-tokens";
import { workloadItemSchema } from "@/schemas/workload";
import {
  createShareReportSchema,
  saveWorkspacePayloadSchema,
  uuidParamSchema,
} from "@/schemas/workspace";
import type { ValidatedWorkload } from "@/types/workload";
import type {
  CloudWorkspaceDetail,
  CloudWorkspaceSummary,
  PublicSharedReportResult,
  SharedReportMeta,
} from "@/types/workspace";

export class WorkspaceServiceError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(code: string, message: string, statusCode = 400) {
    super(message);
    this.name = "WorkspaceServiceError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

interface WorkspaceRow {
  id: string;
  user_id: string;
  name: string;
  catalog_version: string;
  last_verified_date: string;
  created_at: string;
  updated_at: string;
  workspace_workloads?: { count: number }[];
}

interface WorkloadRow {
  id: string;
  workspace_id: string;
  user_id: string;
  client_workload_id: string;
  position: number;
  name: string;
  provider: string;
  model: string;
  monthly_requests: number;
  avg_input_tokens: number;
  avg_output_tokens: number;
  task_type: string;
  quality_requirement: string;
  repeated_input_prefix_pct: number;
  batchable_requests_pct: number;
}

interface SharedReportRow {
  id: string;
  workspace_id: string;
  user_id: string;
  report_title: string;
  token_prefix: string;
  catalog_version: string;
  catalog_verified_date: string;
  created_at: string;
  expires_at: string | null;
  revoked_at: string | null;
}

interface RpcSharedReportRow {
  status: "valid" | "not_found" | "revoked" | "expired";
  report_title: string | null;
  workloads_snapshot: unknown;
  catalog_version: string | null;
  catalog_verified_date: string | null;
  created_at: string | null;
  expires_at: string | null;
}

function mapWorkloadRowToValidated(row: WorkloadRow): ValidatedWorkload | null {
  const parsed = workloadItemSchema.safeParse({
    id: row.client_workload_id,
    name: row.name,
    provider: row.provider,
    model: row.model,
    monthlyRequests: Number(row.monthly_requests),
    avgInputTokens: Number(row.avg_input_tokens),
    avgOutputTokens: Number(row.avg_output_tokens),
    taskType: row.task_type,
    qualityRequirement: row.quality_requirement,
    repeatedInputPrefixPct: Number(row.repeated_input_prefix_pct),
    batchableRequestsPct: Number(row.batchable_requests_pct),
  });

  return parsed.success ? parsed.data : null;
}

function toDbWorkloadRows(
  workspaceId: string,
  userId: string,
  workloads: ValidatedWorkload[]
) {
  return workloads.map((w, index) => ({
    workspace_id: workspaceId,
    user_id: userId,
    client_workload_id: w.id,
    position: index,
    name: w.name,
    provider: w.provider,
    model: w.model,
    monthly_requests: w.monthlyRequests,
    avg_input_tokens: w.avgInputTokens,
    avg_output_tokens: w.avgOutputTokens,
    task_type: w.taskType,
    quality_requirement: w.qualityRequirement,
    repeated_input_prefix_pct: w.repeatedInputPrefixPct,
    batchable_requests_pct: w.batchableRequestsPct,
  }));
}

function mapShareReportMeta(row: SharedReportRow): SharedReportMeta {
  const now = Date.now();
  const isRevoked = row.revoked_at !== null;
  const isExpired =
    row.expires_at !== null && new Date(row.expires_at).getTime() <= now;

  return {
    id: row.id,
    workspaceId: row.workspace_id,
    reportTitle: row.report_title,
    tokenPrefix: row.token_prefix,
    catalogVersion: row.catalog_version,
    catalogVerifiedDate: row.catalog_verified_date,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at,
    isRevoked,
    isExpired,
  };
}

function workloadSignature(
  name: string,
  workloads: readonly ValidatedWorkload[]
): string {
  const normalized = workloads.map((w) => ({
    name: w.name,
    provider: w.provider,
    model: w.model,
    monthlyRequests: w.monthlyRequests,
    avgInputTokens: w.avgInputTokens,
    avgOutputTokens: w.avgOutputTokens,
    taskType: w.taskType,
    qualityRequirement: w.qualityRequirement,
    repeatedInputPrefixPct: w.repeatedInputPrefixPct,
    batchableRequestsPct: w.batchableRequestsPct,
  }));
  return JSON.stringify({ name: name.trim().toLowerCase(), workloads: normalized });
}

export async function listUserWorkspaces(
  supabase: SupabaseClient,
  userId: string
): Promise<CloudWorkspaceSummary[]> {
  const { data, error } = await supabase
    .from("workspaces")
    .select(
      "id, user_id, name, catalog_version, last_verified_date, created_at, updated_at, workspace_workloads(count)"
    )
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error) {
    throw new WorkspaceServiceError(
      "WORKSPACE_LIST_FAILED",
      "Unable to load your saved workspaces right now.",
      500
    );
  }

  return ((data ?? []) as WorkspaceRow[]).map((row) => ({
    id: row.id,
    name: row.name,
    catalogVersion: row.catalog_version,
    lastVerifiedDate: row.last_verified_date,
    workloadCount: row.workspace_workloads?.[0]?.count ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function getUserWorkspaceById(
  supabase: SupabaseClient,
  userId: string,
  workspaceId: string
): Promise<CloudWorkspaceDetail | null> {
  if (!uuidParamSchema.safeParse(workspaceId).success) {
    throw new WorkspaceServiceError(
      "INVALID_WORKSPACE_ID",
      "Invalid workspace identifier.",
      400
    );
  }

  const { data: workspace, error: wsError } = await supabase
    .from("workspaces")
    .select(
      "id, user_id, name, catalog_version, last_verified_date, created_at, updated_at"
    )
    .eq("id", workspaceId)
    .eq("user_id", userId)
    .maybeSingle();

  if (wsError) {
    throw new WorkspaceServiceError(
      "WORKSPACE_FETCH_FAILED",
      "Unable to load the requested workspace.",
      500
    );
  }

  if (!workspace) {
    return null;
  }

  const { data: workloadRows, error: wlError } = await supabase
    .from("workspace_workloads")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("user_id", userId)
    .order("position", { ascending: true });

  if (wlError) {
    throw new WorkspaceServiceError(
      "WORKLOADS_FETCH_FAILED",
      "Unable to load workloads for this workspace.",
      500
    );
  }

  const typedWs = workspace as WorkspaceRow;
  const workloads = ((workloadRows ?? []) as WorkloadRow[])
    .map(mapWorkloadRowToValidated)
    .filter((w): w is ValidatedWorkload => w !== null);

  return {
    id: typedWs.id,
    name: typedWs.name,
    catalogVersion: typedWs.catalog_version,
    lastVerifiedDate: typedWs.last_verified_date,
    createdAt: typedWs.created_at,
    updatedAt: typedWs.updated_at,
    workloads,
  };
}

export async function createUserWorkspace(
  supabase: SupabaseClient,
  userId: string,
  rawInput: unknown
): Promise<CloudWorkspaceDetail> {
  const parsed = saveWorkspacePayloadSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new WorkspaceServiceError(
      "INVALID_WORKSPACE_PAYLOAD",
      parsed.error.issues[0]?.message ?? "Invalid workspace payload.",
      400
    );
  }

  const { name, workloads } = parsed.data;

  const { data: createdWs, error: wsError } = await supabase
    .from("workspaces")
    .insert({
      user_id: userId,
      name,
      catalog_version: PRICING_CATALOG_METADATA.catalogVersion,
      last_verified_date: PRICING_CATALOG_METADATA.lastVerifiedDate,
    })
    .select(
      "id, user_id, name, catalog_version, last_verified_date, created_at, updated_at"
    )
    .single();

  if (wsError || !createdWs) {
    throw new WorkspaceServiceError(
      "WORKSPACE_CREATE_FAILED",
      "Unable to save workspace to the cloud.",
      500
    );
  }

  const typedWs = createdWs as WorkspaceRow;

  const { error: wlError } = await supabase
    .from("workspace_workloads")
    .insert(toDbWorkloadRows(typedWs.id, userId, workloads));

  if (wlError) {
    // Clean up empty workspace row so partial failure leaves no orphan data.
    await supabase
      .from("workspaces")
      .delete()
      .eq("id", typedWs.id)
      .eq("user_id", userId);

    throw new WorkspaceServiceError(
      "WORKLOADS_SAVE_FAILED",
      "Unable to save workspace workloads. No changes were kept.",
      500
    );
  }

  return {
    id: typedWs.id,
    name: typedWs.name,
    catalogVersion: typedWs.catalog_version,
    lastVerifiedDate: typedWs.last_verified_date,
    createdAt: typedWs.created_at,
    updatedAt: typedWs.updated_at,
    workloads,
  };
}

export async function updateUserWorkspace(
  supabase: SupabaseClient,
  userId: string,
  workspaceId: string,
  rawInput: unknown
): Promise<CloudWorkspaceDetail> {
  if (!uuidParamSchema.safeParse(workspaceId).success) {
    throw new WorkspaceServiceError(
      "INVALID_WORKSPACE_ID",
      "Invalid workspace identifier.",
      400
    );
  }

  const parsed = saveWorkspacePayloadSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new WorkspaceServiceError(
      "INVALID_WORKSPACE_PAYLOAD",
      parsed.error.issues[0]?.message ?? "Invalid workspace update payload.",
      400
    );
  }

  const existing = await getUserWorkspaceById(supabase, userId, workspaceId);
  if (!existing) {
    throw new WorkspaceServiceError(
      "WORKSPACE_NOT_FOUND",
      "Workspace not found or you do not have permission to edit it.",
      404
    );
  }

  const { name, workloads } = parsed.data;

  const { data: updatedWs, error: wsError } = await supabase
    .from("workspaces")
    .update({
      name,
      catalog_version: PRICING_CATALOG_METADATA.catalogVersion,
      last_verified_date: PRICING_CATALOG_METADATA.lastVerifiedDate,
    })
    .eq("id", workspaceId)
    .eq("user_id", userId)
    .select(
      "id, user_id, name, catalog_version, last_verified_date, created_at, updated_at"
    )
    .single();

  if (wsError || !updatedWs) {
    throw new WorkspaceServiceError(
      "WORKSPACE_UPDATE_FAILED",
      "Unable to update the workspace.",
      500
    );
  }

  const { error: delError } = await supabase
    .from("workspace_workloads")
    .delete()
    .eq("workspace_id", workspaceId)
    .eq("user_id", userId);

  if (delError) {
    throw new WorkspaceServiceError(
      "WORKLOADS_UPDATE_FAILED",
      "Unable to replace existing workspace workloads.",
      500
    );
  }

  const { error: insError } = await supabase
    .from("workspace_workloads")
    .insert(toDbWorkloadRows(workspaceId, userId, workloads));

  if (insError) {
    // Attempt rollback to previous workloads on insert error.
    await supabase
      .from("workspace_workloads")
      .insert(toDbWorkloadRows(workspaceId, userId, existing.workloads));

    throw new WorkspaceServiceError(
      "WORKLOADS_UPDATE_FAILED",
      "Unable to save updated workloads; previous workloads were restored.",
      500
    );
  }

  const typedWs = updatedWs as WorkspaceRow;
  return {
    id: typedWs.id,
    name: typedWs.name,
    catalogVersion: typedWs.catalog_version,
    lastVerifiedDate: typedWs.last_verified_date,
    createdAt: typedWs.created_at,
    updatedAt: typedWs.updated_at,
    workloads,
  };
}

export async function deleteUserWorkspace(
  supabase: SupabaseClient,
  userId: string,
  workspaceId: string
): Promise<boolean> {
  if (!uuidParamSchema.safeParse(workspaceId).success) {
    throw new WorkspaceServiceError(
      "INVALID_WORKSPACE_ID",
      "Invalid workspace identifier.",
      400
    );
  }

  const { data, error } = await supabase
    .from("workspaces")
    .delete()
    .eq("id", workspaceId)
    .eq("user_id", userId)
    .select("id");

  if (error) {
    throw new WorkspaceServiceError(
      "WORKSPACE_DELETE_FAILED",
      "Unable to delete the workspace.",
      500
    );
  }

  return Array.isArray(data) && data.length > 0;
}

/**
 * Imports local workloads into a new cloud workspace while preventing
 * accidental duplicate imports of identical workspace name + workloads.
 */
export async function importLocalWorkloadsToWorkspace(
  supabase: SupabaseClient,
  userId: string,
  rawInput: unknown
): Promise<{
  workspace: CloudWorkspaceDetail;
  duplicatePrevented: boolean;
}> {
  const parsed = saveWorkspacePayloadSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new WorkspaceServiceError(
      "INVALID_WORKSPACE_PAYLOAD",
      parsed.error.issues[0]?.message ?? "Invalid local workload import payload.",
      400
    );
  }

  const targetSignature = workloadSignature(
    parsed.data.name,
    parsed.data.workloads
  );

  const existingList = await listUserWorkspaces(supabase, userId);
  const sameNamed = existingList.filter(
    (w) => w.name.trim().toLowerCase() === parsed.data.name.trim().toLowerCase()
  );

  for (const candidate of sameNamed) {
    const detail = await getUserWorkspaceById(supabase, userId, candidate.id);
    if (
      detail &&
      workloadSignature(detail.name, detail.workloads) === targetSignature
    ) {
      return {
        workspace: detail,
        duplicatePrevented: true,
      };
    }
  }

  const workspace = await createUserWorkspace(supabase, userId, parsed.data);
  return {
    workspace,
    duplicatePrevented: false,
  };
}

export async function createWorkspaceShareReport(
  supabase: SupabaseClient,
  userId: string,
  workspaceId: string,
  rawInput: unknown = {}
): Promise<{
  shareReport: SharedReportMeta;
  rawToken: string;
}> {
  if (!uuidParamSchema.safeParse(workspaceId).success) {
    throw new WorkspaceServiceError(
      "INVALID_WORKSPACE_ID",
      "Invalid workspace identifier.",
      400
    );
  }

  const parsed = createShareReportSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new WorkspaceServiceError(
      "INVALID_SHARE_PAYLOAD",
      parsed.error.issues[0]?.message ?? "Invalid share report options.",
      400
    );
  }

  const workspace = await getUserWorkspaceById(supabase, userId, workspaceId);
  if (!workspace) {
    throw new WorkspaceServiceError(
      "WORKSPACE_NOT_FOUND",
      "Workspace not found or you do not have permission to share it.",
      404
    );
  }

  if (workspace.workloads.length === 0) {
    throw new WorkspaceServiceError(
      "EMPTY_WORKSPACE",
      "Add at least one valid workload before creating a share link.",
      400
    );
  }

  const rawToken = generateShareToken();
  const tokenHash = hashShareToken(rawToken);
  const tokenPrefix = getShareTokenPrefix(rawToken);
  const reportTitle = parsed.data.reportTitle ?? workspace.name;
  const expiresAt =
    parsed.data.expiresInDays !== undefined && parsed.data.expiresInDays !== null
      ? new Date(
          Date.now() + parsed.data.expiresInDays * 24 * 60 * 60 * 1000
        ).toISOString()
      : null;

  const { data, error } = await supabase
    .from("shared_reports")
    .insert({
      workspace_id: workspace.id,
      user_id: userId,
      report_title: reportTitle,
      token_hash: tokenHash,
      token_prefix: tokenPrefix,
      workloads_snapshot: workspace.workloads,
      catalog_version: workspace.catalogVersion,
      catalog_verified_date: workspace.lastVerifiedDate,
      expires_at: expiresAt,
    })
    .select(
      "id, workspace_id, user_id, report_title, token_prefix, catalog_version, catalog_verified_date, created_at, expires_at, revoked_at"
    )
    .single();

  if (error || !data) {
    throw new WorkspaceServiceError(
      "SHARE_CREATE_FAILED",
      "Unable to generate a shareable report link right now.",
      500
    );
  }

  return {
    shareReport: mapShareReportMeta(data as SharedReportRow),
    rawToken,
  };
}

export async function listWorkspaceShareReports(
  supabase: SupabaseClient,
  userId: string,
  workspaceId: string
): Promise<SharedReportMeta[]> {
  if (!uuidParamSchema.safeParse(workspaceId).success) {
    throw new WorkspaceServiceError(
      "INVALID_WORKSPACE_ID",
      "Invalid workspace identifier.",
      400
    );
  }

  const { data, error } = await supabase
    .from("shared_reports")
    .select(
      "id, workspace_id, user_id, report_title, token_prefix, catalog_version, catalog_verified_date, created_at, expires_at, revoked_at"
    )
    .eq("workspace_id", workspaceId)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new WorkspaceServiceError(
      "SHARE_LIST_FAILED",
      "Unable to list share links for this workspace.",
      500
    );
  }

  return ((data ?? []) as SharedReportRow[]).map(mapShareReportMeta);
}

export async function revokeShareReport(
  supabase: SupabaseClient,
  userId: string,
  shareId: string
): Promise<SharedReportMeta | null> {
  if (!uuidParamSchema.safeParse(shareId).success) {
    throw new WorkspaceServiceError(
      "INVALID_SHARE_ID",
      "Invalid share report identifier.",
      400
    );
  }

  const { data, error } = await supabase
    .from("shared_reports")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", shareId)
    .eq("user_id", userId)
    .select(
      "id, workspace_id, user_id, report_title, token_prefix, catalog_version, catalog_verified_date, created_at, expires_at, revoked_at"
    )
    .maybeSingle();

  if (error) {
    throw new WorkspaceServiceError(
      "SHARE_REVOKE_FAILED",
      "Unable to revoke this share link.",
      500
    );
  }

  return data ? mapShareReportMeta(data as SharedReportRow) : null;
}

export async function getPublicSharedReportByToken(
  supabase: SupabaseClient,
  rawToken: string
): Promise<PublicSharedReportResult> {
  if (!isShareTokenFormatValid(rawToken)) {
    return { status: "not_found" };
  }

  const tokenHash = hashShareToken(rawToken);
  const { data, error } = await supabase.rpc("get_shared_report_by_hash", {
    p_token_hash: tokenHash,
  });

  if (error) {
    throw new WorkspaceServiceError(
      "SHARE_LOOKUP_FAILED",
      "Unable to verify this shared report link right now.",
      500
    );
  }

  const row = (Array.isArray(data) ? data[0] : data) as
    | RpcSharedReportRow
    | undefined;

  if (!row || row.status === "not_found") {
    return { status: "not_found" };
  }
  if (row.status === "revoked") {
    return { status: "revoked" };
  }
  if (row.status === "expired") {
    return { status: "expired" };
  }

  const rawSnapshot = Array.isArray(row.workloads_snapshot)
    ? row.workloads_snapshot
    : [];
  const workloads = rawSnapshot
    .map((item) => workloadItemSchema.safeParse(item))
    .filter((res) => res.success)
    .map((res) => res.data);

  if (workloads.length === 0 || !row.report_title || !row.catalog_version) {
    return { status: "not_found" };
  }

  return {
    status: "valid",
    reportTitle: row.report_title,
    workloads,
    catalogVersion: row.catalog_version,
    catalogVerifiedDate: row.catalog_verified_date ?? "Unknown",
    createdAt: row.created_at ?? new Date().toISOString(),
    expiresAt: row.expires_at,
  };
}
