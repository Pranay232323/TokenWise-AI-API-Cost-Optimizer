import {
  handleDeleteWorkspace,
  handleGetWorkspace,
  handleUpdateWorkspace,
} from "@/lib/workspaces/api-helpers";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  return handleGetWorkspace(id);
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  return handleUpdateWorkspace(request, id);
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  return handleDeleteWorkspace(id);
}
