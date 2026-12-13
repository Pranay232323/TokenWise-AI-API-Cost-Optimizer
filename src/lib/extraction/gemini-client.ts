import { GoogleGenAI } from "@google/genai";
import {
  buildExtractionUserPrompt,
  EXTRACTION_SYSTEM_PROMPT,
  GEMINI_EXTRACTION_MODEL,
  GEMINI_EXTRACTION_RESPONSE_SCHEMA,
} from "@/lib/extraction/prompts";

export interface GeminiExtractionCallResult {
  rawText: string;
  modelUsed: string;
  usageTokens: {
    promptTokens: number;
    candidatesTokens: number;
    totalTokens: number;
  } | null;
}

export class GeminiNotConfiguredError extends Error {
  constructor() {
    super(
      "AI extraction is currently unavailable because GEMINI_API_KEY is not configured on the server."
    );
    this.name = "GeminiNotConfiguredError";
  }
}

export class GeminiServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiServiceError";
  }
}

const GEMINI_TIMEOUT_MS = 25_000;
const TRANSIENT_RETRY_DELAYS_MS = [700, 1400] as const;

function getErrorStatusCode(error: unknown): number | undefined {
  if (typeof error === "object" && error !== null && "status" in error) {
    const status = (error as { status?: unknown }).status;
    if (typeof status === "number") return status;
  }
  return undefined;
}

function isTransientGeminiError(error: unknown): boolean {
  const status = getErrorStatusCode(error);
  if (status === 503 || status === 429 || status === 500 || status === 502) {
    return true;
  }
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    return (
      msg.includes("503") ||
      msg.includes("unavailable") ||
      msg.includes("high demand") ||
      msg.includes("econnreset") ||
      msg.includes("etimedout")
    );
  }
  return false;
}

function classifyGeminiFailureMessage(error: unknown): string {
  if (error instanceof Error && error.name === "AbortError") {
    return "The AI extraction request timed out. Please try again or enter workloads manually.";
  }

  const status = getErrorStatusCode(error);
  const rawMessage = error instanceof Error ? error.message.toLowerCase() : "";

  if (status === 401 || status === 403 || rawMessage.includes("api_key_invalid")) {
    return "The configured Gemini API key was rejected by Google AI. Verify GEMINI_API_KEY in .env.local and restart the server, or use the manual workload form.";
  }

  if (status === 503 || rawMessage.includes("high demand") || rawMessage.includes("unavailable")) {
    return "Gemini is temporarily experiencing high demand. Please click Retry in a few seconds, or use the manual workload form.";
  }

  if (status === 429 || rawMessage.includes("resource_exhausted") || rawMessage.includes("quota")) {
    return "Gemini API quota or rate limit was temporarily reached. Please retry shortly or use the manual workload form.";
  }

  // Never forward raw SDK error payloads or request headers that could reference secrets.
  return "Unable to reach the Gemini extraction service right now. Please try again or configure workloads manually.";
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function extractWorkloadsWithGemini(
  description: string
): Promise<GeminiExtractionCallResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiNotConfiguredError();
  }

  const ai = new GoogleGenAI({ apiKey });
  const maxAttempts = TRANSIENT_RETRY_DELAYS_MS.length + 1;
  let lastError: unknown;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const controller = new AbortController();
    const timeoutHandle = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

    try {
      const response = await ai.models.generateContent({
        model: GEMINI_EXTRACTION_MODEL,
        contents: buildExtractionUserPrompt(description),
        config: {
          systemInstruction: EXTRACTION_SYSTEM_PROMPT,
          responseMimeType: "application/json",
          responseSchema: GEMINI_EXTRACTION_RESPONSE_SCHEMA,
          temperature: 0.1,
          maxOutputTokens: 4096,
          thinkingConfig: {
            thinkingBudget: 0,
          },
          abortSignal: controller.signal,
        },
      });

      const rawText = response.text ?? "";
      const usage = response.usageMetadata;
      const usageTokens = usage
        ? {
            promptTokens: usage.promptTokenCount ?? 0,
            candidatesTokens: usage.candidatesTokenCount ?? 0,
            totalTokens: usage.totalTokenCount ?? 0,
          }
        : null;

      return {
        rawText,
        modelUsed: GEMINI_EXTRACTION_MODEL,
        usageTokens,
      };
    } catch (error) {
      lastError = error;

      const isAbort = error instanceof Error && error.name === "AbortError";
      const hasMoreAttempts = attempt < maxAttempts - 1;

      if (!isAbort && hasMoreAttempts && isTransientGeminiError(error)) {
        await sleep(TRANSIENT_RETRY_DELAYS_MS[attempt]);
        continue;
      }

      throw new GeminiServiceError(classifyGeminiFailureMessage(error));
    } finally {
      clearTimeout(timeoutHandle);
    }
  }

  throw new GeminiServiceError(classifyGeminiFailureMessage(lastError));
}
