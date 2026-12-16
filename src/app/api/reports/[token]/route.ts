import { handleGetPublicReport } from "@/lib/workspaces/api-helpers";

interface RouteContext {
  params: Promise<{ token: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  const { token } = await context.params;
  return handleGetPublicReport(request, token);
}
