import {
  handleCreateWorkspace,
  handleListWorkspaces,
} from "@/lib/workspaces/api-helpers";

export async function GET() {
  return handleListWorkspaces();
}

export async function POST(request: Request) {
  return handleCreateWorkspace(request);
}
