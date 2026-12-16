import { handleRevokeWorkspaceShare } from "@/lib/workspaces/api-helpers";

interface RouteContext {
  params: Promise<{ id: string; shareId: string }>;
}

export async function POST(_request: Request, context: RouteContext) {
  const { id, shareId } = await context.params;
  return handleRevokeWorkspaceShare(id, shareId);
}
