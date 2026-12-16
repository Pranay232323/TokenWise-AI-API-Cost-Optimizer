import { handleCreateLeadReport } from "@/lib/leads/service";

export async function POST(request: Request) {
  return handleCreateLeadReport(request);
}
