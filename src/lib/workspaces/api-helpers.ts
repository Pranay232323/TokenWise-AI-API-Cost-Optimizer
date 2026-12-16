import { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import {
  getClientIpFromHeaders,
  InMemoryIpRateLimiter,
} from "@/lib/security/rate-limiter";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  createServerSupabaseClient,
  getAuthenticatedUser,
} from "@/lib/supabase/server";
import {
  createUserWorkspace,
  createWorkspaceShareReport,
  deleteUserWorkspace,
  getPublicSharedReportByToken,
  getUserWorkspaceById,
  importLocalWorkloadsToWorkspace,
  listUserWorkspaces,
  listWorkspaceShareReports,
  revokeShareReport,
  updateUserWorkspace,
  WorkspaceServiceError,
} from "@/lib/workspaces/service";
import { uuidParamSchema } from "@/schemas/workspace";

export const publicReportRateLimiter = new InMemoryIpRateLimiter({
  maxRequestsPerMinute: 30,
  maxRequestsPerHour: 200,
});

export interface AuthSessionContext {
  supabase: SupabaseClient | null;
  user: User | null;
}

export type AuthContextResolver = () => Promise<AuthSessionContext>;
export type PublicSupabaseResolver = () => Promise<SupabaseClient | null>;

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store",
} as const;

function jsonOk(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, { status, headers: NO_STORE_HEADERS });
}

function jsonError(code: string, message: string, status: number): NextResponse {
  return NextResponse.json(
    { error: { code, message } },
    { status, headers: NO_STORE_HEADERS }
  );
}

function handleServiceError(error: unknown): NextResponse {
  if (error instanceof WorkspaceServiceError) {
    return jsonError(error.code, error.message, error.statusCode);
  }
  return jsonError(
    "INTERNAL_ERROR",
    "An unexpected server error occurred.",
    500
  );
}

async function parseJsonBody(
  request: Request
): Promise<{ ok: true; body: unknown } | { ok: false; response: NextResponse }> {
  try {
    const body = await request.json();
    return { ok: true, body };
  } catch {
    return {
      ok: false,
      response: jsonError("INVALID_JSON", "Request body must be valid JSON.", 400),
    };
  }
}

async function requireAuthContext(
  resolveAuth: AuthContextResolver = getAuthenticatedUser
): Promise<
  | { ok: true; supabase: SupabaseClient; user: User }
  | { ok: false; response: NextResponse }
> {
  if (!isSupabaseConfigured() && resolveAuth === getAuthenticatedUser) {
    return {
      ok: false,
      response: jsonError(
        "SUPABASE_NOT_CONFIGURED",
        "Cloud persistence is unavailable because Supabase environment variables are not configured.",
        503
      ),
    };
  }

  const { supabase, user } = await resolveAuth();
  if (!supabase) {
    return {
      ok: false,
      response: jsonError(
        "SUPABASE_NOT_CONFIGURED",
        "Cloud persistence is unavailable because Supabase environment variables are not configured.",
        503
      ),
    };
  }

  if (!user) {
    return {
      ok: false,
      response: jsonError(
        "UNAUTHORIZED",
        "Sign in to access saved cloud workspaces.",
        401
      ),
    };
  }

  return { ok: true, supabase, user };
}

export async function handleListWorkspaces(
  resolveAuth: AuthContextResolver = getAuthenticatedUser
): Promise<NextResponse> {
  const auth = await requireAuthContext(resolveAuth);
  if (!auth.ok) return auth.response;

  try {
    const workspaces = await listUserWorkspaces(auth.supabase, auth.user.id);
    return jsonOk({ workspaces }, 200);
  } catch (error) {
    return handleServiceError(error);
  }
}

export async function handleCreateWorkspace(
  request: Request,
  resolveAuth: AuthContextResolver = getAuthenticatedUser
): Promise<NextResponse> {
  const auth = await requireAuthContext(resolveAuth);
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  try {
    const workspace = await createUserWorkspace(
      auth.supabase,
      auth.user.id,
      parsed.body
    );
    return jsonOk({ workspace }, 201);
  } catch (error) {
    return handleServiceError(error);
  }
}

export async function handleImportWorkspaces(
  request: Request,
  resolveAuth: AuthContextResolver = getAuthenticatedUser
): Promise<NextResponse> {
  const auth = await requireAuthContext(resolveAuth);
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  try {
    const result = await importLocalWorkloadsToWorkspace(
      auth.supabase,
      auth.user.id,
      parsed.body
    );
    return jsonOk(result, result.duplicatePrevented ? 200 : 201);
  } catch (error) {
    return handleServiceError(error);
  }
}

export async function handleGetWorkspace(
  workspaceId: string,
  resolveAuth: AuthContextResolver = getAuthenticatedUser
): Promise<NextResponse> {
  const auth = await requireAuthContext(resolveAuth);
  if (!auth.ok) return auth.response;

  try {
    const workspace = await getUserWorkspaceById(
      auth.supabase,
      auth.user.id,
      workspaceId
    );
    if (!workspace) {
      return jsonError("WORKSPACE_NOT_FOUND", "Workspace not found.", 404);
    }
    return jsonOk({ workspace }, 200);
  } catch (error) {
    return handleServiceError(error);
  }
}

export async function handleUpdateWorkspace(
  request: Request,
  workspaceId: string,
  resolveAuth: AuthContextResolver = getAuthenticatedUser
): Promise<NextResponse> {
  const auth = await requireAuthContext(resolveAuth);
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  try {
    const workspace = await updateUserWorkspace(
      auth.supabase,
      auth.user.id,
      workspaceId,
      parsed.body
    );
    return jsonOk({ workspace }, 200);
  } catch (error) {
    return handleServiceError(error);
  }
}

export async function handleDeleteWorkspace(
  workspaceId: string,
  resolveAuth: AuthContextResolver = getAuthenticatedUser
): Promise<NextResponse> {
  const auth = await requireAuthContext(resolveAuth);
  if (!auth.ok) return auth.response;

  try {
    const deleted = await deleteUserWorkspace(
      auth.supabase,
      auth.user.id,
      workspaceId
    );
    if (!deleted) {
      return jsonError("WORKSPACE_NOT_FOUND", "Workspace not found.", 404);
    }
    return jsonOk({ deleted: true, id: workspaceId }, 200);
  } catch (error) {
    return handleServiceError(error);
  }
}

export async function handleListWorkspaceShares(
  workspaceId: string,
  resolveAuth: AuthContextResolver = getAuthenticatedUser
): Promise<NextResponse> {
  const auth = await requireAuthContext(resolveAuth);
  if (!auth.ok) return auth.response;

  try {
    const workspace = await getUserWorkspaceById(
      auth.supabase,
      auth.user.id,
      workspaceId
    );
    if (!workspace) {
      return jsonError("WORKSPACE_NOT_FOUND", "Workspace not found.", 404);
    }
    const shares = await listWorkspaceShareReports(
      auth.supabase,
      auth.user.id,
      workspaceId
    );
    return jsonOk({ shares }, 200);
  } catch (error) {
    return handleServiceError(error);
  }
}

export async function handleCreateWorkspaceShare(
  request: Request,
  workspaceId: string,
  resolveAuth: AuthContextResolver = getAuthenticatedUser
): Promise<NextResponse> {
  const auth = await requireAuthContext(resolveAuth);
  if (!auth.ok) return auth.response;

  let body: unknown = {};
  const rawText = await request.text();
  if (rawText.trim().length > 0) {
    try {
      body = JSON.parse(rawText);
    } catch {
      return jsonError("INVALID_JSON", "Request body must be valid JSON.", 400);
    }
  }

  try {
    const result = await createWorkspaceShareReport(
      auth.supabase,
      auth.user.id,
      workspaceId,
      body
    );
    return jsonOk(
      {
        shareReport: result.shareReport,
        sharePath: `/reports/${result.rawToken}`,
      },
      201
    );
  } catch (error) {
    return handleServiceError(error);
  }
}

export async function handleRevokeWorkspaceShare(
  workspaceId: string,
  shareId: string,
  resolveAuth: AuthContextResolver = getAuthenticatedUser
): Promise<NextResponse> {
  const auth = await requireAuthContext(resolveAuth);
  if (!auth.ok) return auth.response;

  if (!uuidParamSchema.safeParse(workspaceId).success) {
    return jsonError(
      "INVALID_WORKSPACE_ID",
      "Invalid workspace identifier.",
      400
    );
  }

  try {
    const workspace = await getUserWorkspaceById(
      auth.supabase,
      auth.user.id,
      workspaceId
    );
    if (!workspace) {
      return jsonError("WORKSPACE_NOT_FOUND", "Workspace not found.", 404);
    }

    const existingShares = await listWorkspaceShareReports(
      auth.supabase,
      auth.user.id,
      workspaceId
    );
    const belongsToWorkspace = existingShares.some((s) => s.id === shareId);
    if (!belongsToWorkspace) {
      return jsonError(
        "SHARE_NOT_FOUND",
        "Share link not found for this workspace.",
        404
      );
    }

    const revoked = await revokeShareReport(
      auth.supabase,
      auth.user.id,
      shareId
    );
    if (!revoked) {
      return jsonError("SHARE_NOT_FOUND", "Share link not found.", 404);
    }

    return jsonOk({ shareReport: revoked }, 200);
  } catch (error) {
    return handleServiceError(error);
  }
}

export async function handleGetPublicReport(
  request: Request,
  rawToken: string,
  resolvePublicSupabase: PublicSupabaseResolver = createServerSupabaseClient
): Promise<NextResponse> {
  const ip = getClientIpFromHeaders(request.headers);
  const limit = publicReportRateLimiter.check(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMITED",
          message: "Too many shared report lookups. Please wait a moment and try again.",
        },
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSeconds),
        },
      }
    );
  }

  if (!isSupabaseConfigured() && resolvePublicSupabase === createServerSupabaseClient) {
    return jsonError(
      "SUPABASE_NOT_CONFIGURED",
      "Shared reports are unavailable because Supabase is not configured.",
      503
    );
  }

  const supabase = await resolvePublicSupabase();
  if (!supabase) {
    return jsonError(
      "SUPABASE_NOT_CONFIGURED",
      "Shared reports are unavailable because Supabase is not configured.",
      503
    );
  }

  try {
    const result = await getPublicSharedReportByToken(supabase, rawToken);
    if (result.status === "not_found") {
      return jsonError(
        "REPORT_NOT_FOUND",
        "This shared report link is invalid or no longer exists.",
        404
      );
    }
    if (result.status === "revoked") {
      return jsonError(
        "REPORT_REVOKED",
        "This shared report link has been revoked by its owner.",
        410
      );
    }
    if (result.status === "expired") {
      return jsonError(
        "REPORT_EXPIRED",
        "This shared report link has expired.",
        410
      );
    }

    return jsonOk({ report: result }, 200);
  } catch (error) {
    return handleServiceError(error);
  }
}
