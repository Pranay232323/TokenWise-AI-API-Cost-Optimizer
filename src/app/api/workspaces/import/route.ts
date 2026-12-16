import { handleImportWorkspaces } from "@/lib/workspaces/api-helpers";

export async function POST(request: Request) {
  return handleImportWorkspaces(request);
}
