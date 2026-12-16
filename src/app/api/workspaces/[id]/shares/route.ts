import {
  handleCreateWorkspaceShare,
  handleListWorkspaceShares,
} from "@/lib/workspaces/api-helpers";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  return handleListWorkspaceShares(id);
}

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params;
  return handleCreateWorkspaceShare(request, id);
}
