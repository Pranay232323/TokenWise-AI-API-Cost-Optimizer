import { NextResponse } from "next/server";
import { processExtractWorkloadsRequest } from "@/lib/extraction/service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_REQUEST",
          message: "Request body must be valid JSON.",
        },
      },
      { status: 400 }
    );
  }

  const result = await processExtractWorkloadsRequest(rawBody, request.headers);

  return NextResponse.json(result.body, {
    status: result.status,
    headers: {
      "Cache-Control": "no-store",
      ...(result.headers ?? {}),
    },
  });
}
