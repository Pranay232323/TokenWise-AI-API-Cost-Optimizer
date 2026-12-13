import {
  extractWorkloadsWithGemini,
  GeminiNotConfiguredError,
  GeminiServiceError,
  type GeminiExtractionCallResult,
} from "@/lib/extraction/gemini-client";
import {
  ExtractionValidationError,
  parseAndValidateGeminiPayload,
} from "@/lib/extraction/validator";
import {
  computeActualRequestCostUsd,
  dailyBudgetGuard,
  DailyBudgetGuard,
} from "@/lib/security/budget-guard";
import {
  extractWorkloadsRateLimiter,
  getClientIpFromHeaders,
  InMemoryIpRateLimiter,
} from "@/lib/security/rate-limiter";
import { extractWorkloadsRequestSchema } from "@/schemas/extraction";
import {
  EXTRACTION_MAX_INPUT_LENGTH,
  type ExtractionApiErrorResponse,
  type ExtractionApiSuccessResponse,
} from "@/types/extraction";

export interface ExtractWorkloadsServiceDeps {
  callGemini?: (description: string) => Promise<GeminiExtractionCallResult>;
  rateLimiter?: InMemoryIpRateLimiter;
  budgetGuard?: DailyBudgetGuard;
  isApiKeyConfigured?: () => boolean;
  idGenerator?: () => string;
}

export interface ExtractWorkloadsServiceResult {
  status: number;
  headers?: Record<string, string>;
  body: ExtractionApiSuccessResponse | ExtractionApiErrorResponse;
}

function errorResult(
  status: number,
  code: ExtractionApiErrorResponse["error"]["code"],
  message: string,
  extra?: { retryAfterSeconds?: number; headers?: Record<string, string> }
): ExtractWorkloadsServiceResult {
  return {
    status,
    headers: extra?.headers,
    body: {
      error: {
        code,
        message,
        ...(extra?.retryAfterSeconds !== undefined
          ? { retryAfterSeconds: extra.retryAfterSeconds }
          : {}),
      },
    },
  };
}

export async function processExtractWorkloadsRequest(
  rawBody: unknown,
  requestHeaders: Headers,
  deps: ExtractWorkloadsServiceDeps = {}
): Promise<ExtractWorkloadsServiceResult> {
  const rateLimiter = deps.rateLimiter ?? extractWorkloadsRateLimiter;
  const budgetGuard = deps.budgetGuard ?? dailyBudgetGuard;
  const callGemini = deps.callGemini ?? extractWorkloadsWithGemini;
  const isApiKeyConfigured =
    deps.isApiKeyConfigured ?? (() => Boolean(process.env.GEMINI_API_KEY?.trim()));

  // 1. Validate request payload and input length
  const parsedBody = extractWorkloadsRequestSchema.safeParse(rawBody);
  if (!parsedBody.success) {
    const firstIssue = parsedBody.error.issues[0];
    const isTooLong =
      typeof (rawBody as { description?: unknown })?.description === "string" &&
      (rawBody as { description: string }).description.trim().length >
        EXTRACTION_MAX_INPUT_LENGTH;

    return errorResult(
      400,
      isTooLong ? "INPUT_TOO_LONG" : "INVALID_REQUEST",
      firstIssue?.message ?? "Invalid workload extraction request."
    );
  }

  // 2. Per-IP rate limiting
  const clientIp = getClientIpFromHeaders(requestHeaders);
  const rateLimit = rateLimiter.check(clientIp);
  if (!rateLimit.allowed) {
    return errorResult(
      429,
      "RATE_LIMITED",
      `Too many extraction requests from this IP. Please wait ${rateLimit.retryAfterSeconds} seconds before trying again, or enter workloads manually.`,
      {
        retryAfterSeconds: rateLimit.retryAfterSeconds,
        headers: {
          "Retry-After": String(rateLimit.retryAfterSeconds),
        },
      }
    );
  }

  // 3. Verify server-side Gemini API key is configured
  if (!isApiKeyConfigured()) {
    return errorResult(
      503,
      "GEMINI_NOT_CONFIGURED",
      "AI workload extraction is unavailable because GEMINI_API_KEY is not configured on the server. You can continue using the manual workload form."
    );
  }

  // 4. Enforce daily request & $5 spend cap
  const reservation = await budgetGuard.reserveRequest();
  if (!reservation.allowed) {
    return errorResult(
      429,
      "BUDGET_EXCEEDED",
      reservation.reason ??
        "Daily AI extraction budget limit reached. Please enter workloads manually."
    );
  }

  // 5. Call Gemini & validate structured JSON strictly with Zod
  try {
    const geminiResult = await callGemini(parsedBody.data.description);

    const actualCostUsd = geminiResult.usageTokens
      ? computeActualRequestCostUsd(
          geminiResult.usageTokens.promptTokens,
          geminiResult.usageTokens.candidatesTokens
        )
      : null;

    const updatedBudgetStatus = await budgetGuard.reconcileActualUsage(
      reservation.reservedCostUsd,
      actualCostUsd
    );

    const validatedResponse = parseAndValidateGeminiPayload(
      geminiResult.rawText,
      {
        modelUsed: geminiResult.modelUsed,
        budgetStatus: updatedBudgetStatus,
        idGenerator: deps.idGenerator,
        sourceDescription: parsedBody.data.description,
      }
    );

    return {
      status: 200,
      body: validatedResponse,
    };
  } catch (error) {
    if (error instanceof GeminiNotConfiguredError) {
      return errorResult(503, "GEMINI_NOT_CONFIGURED", error.message);
    }

    if (error instanceof ExtractionValidationError) {
      return errorResult(
        502,
        "EXTRACTION_VALIDATION_FAILED",
        "The AI response could not be validated against TokenWise workload rules. Please retry or use the manual workload form."
      );
    }

    if (error instanceof GeminiServiceError) {
      return errorResult(503, "GEMINI_UNAVAILABLE", error.message);
    }

    return errorResult(
      503,
      "GEMINI_UNAVAILABLE",
      "AI workload extraction encountered an unexpected service error. Please retry or use the manual workload form."
    );
  }
}
