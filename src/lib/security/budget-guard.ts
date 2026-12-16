import { mkdir, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { ExtractionBudgetStatus } from "@/types/extraction";

/**
 * Official Google Gemini 2.5 Flash paid-tier reference rates (USD per 1M tokens)
 * used strictly to compute conservative server-side spend caps.
 * - Input:  $0.30 / 1M tokens
 * - Output: $2.50 / 1M tokens (includes thinking tokens if enabled)
 */
export const GEMINI_25_FLASH_INPUT_USD_PER_M = 0.3;
export const GEMINI_25_FLASH_OUTPUT_USD_PER_M = 2.5;

export const DAILY_LLM_SPEND_CAP_USD = 5.0;
export const DAILY_MAX_EXTRACTION_REQUESTS = 250;

// Conservative worst-case per-request budget reservation:
// ~3,000 input tokens (system prompt + 5,000 chars user text)
// ~4,096 output tokens (structured JSON + safety headroom)
const CONSERVATIVE_MAX_INPUT_TOKENS = 3000;
const CONSERVATIVE_MAX_OUTPUT_TOKENS = 4096;

export const CONSERVATIVE_REQUEST_COST_USD = Number(
  (
    (CONSERVATIVE_MAX_INPUT_TOKENS / 1_000_000) *
      GEMINI_25_FLASH_INPUT_USD_PER_M +
    (CONSERVATIVE_MAX_OUTPUT_TOKENS / 1_000_000) *
      GEMINI_25_FLASH_OUTPUT_USD_PER_M
  ).toFixed(6)
); // ~$0.01114 per request

export interface DailyBudgetRecord {
  dateUtc: string;
  requestCount: number;
  spentUsd: number;
}

export interface BudgetReservationResult {
  allowed: boolean;
  reservedCostUsd: number;
  status: ExtractionBudgetStatus;
  reason?: string;
}

export interface BudgetStore {
  readDay(dateUtc: string): Promise<DailyBudgetRecord>;
  writeDay(record: DailyBudgetRecord): Promise<void>;
}

/**
 * Local persistent file-backed BudgetStore.
 * Survives Node.js server restarts in single-host / local environments.
 *
 * Production multi-instance deployment should swap in a Supabase-backed
 * atomic RPC store implementing the same BudgetStore interface.
 */
function getDefaultBudgetFilePath(): string {
  const isServerless = Boolean(
    process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
  );
  const baseDir = isServerless ? os.tmpdir() : process.cwd();
  return path.join(baseDir, ".tokenwise-state", "daily-budget.json");
}

export class FileBudgetStore implements BudgetStore {
  private readonly filePath: string;
  private memoryFallback: DailyBudgetRecord | null = null;

  constructor(filePath = getDefaultBudgetFilePath()) {
    this.filePath = filePath;
  }

  async readDay(dateUtc: string): Promise<DailyBudgetRecord> {
    try {
      const content = await readFile(this.filePath, "utf-8");
      const parsed = JSON.parse(content) as Partial<DailyBudgetRecord>;
      if (
        parsed.dateUtc === dateUtc &&
        typeof parsed.requestCount === "number" &&
        typeof parsed.spentUsd === "number" &&
        Number.isFinite(parsed.requestCount) &&
        Number.isFinite(parsed.spentUsd)
      ) {
        const record = {
          dateUtc,
          requestCount: Math.max(0, parsed.requestCount),
          spentUsd: Math.max(0, parsed.spentUsd),
        };
        this.memoryFallback = record;
        return record;
      }
    } catch {
      if (this.memoryFallback?.dateUtc === dateUtc) {
        return { ...this.memoryFallback };
      }
    }

    return { dateUtc, requestCount: 0, spentUsd: 0 };
  }

  async writeDay(record: DailyBudgetRecord): Promise<void> {
    this.memoryFallback = { ...record };
    try {
      const dir = path.dirname(this.filePath);
      await mkdir(dir, { recursive: true });
      await writeFile(this.filePath, JSON.stringify(record, null, 2), "utf-8");
    } catch (error) {
      console.warn(
        "[TokenWise] Unable to persist budget state to disk; retaining in-memory instance record.",
        error instanceof Error ? error.message : String(error)
      );
    }
  }
}

export function getTodayUtcDateKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function computeActualRequestCostUsd(
  inputTokens: number,
  outputTokens: number
): number {
  const safeInput = Math.max(0, inputTokens);
  const safeOutput = Math.max(0, outputTokens);
  return Number(
    (
      (safeInput / 1_000_000) * GEMINI_25_FLASH_INPUT_USD_PER_M +
      (safeOutput / 1_000_000) * GEMINI_25_FLASH_OUTPUT_USD_PER_M
    ).toFixed(6)
  );
}

export class DailyBudgetGuard {
  private readonly store: BudgetStore;
  private readonly capUsd: number;
  private readonly maxRequests: number;
  private readonly reserveCostUsd: number;
  private writeQueue: Promise<unknown> = Promise.resolve();

  constructor(options?: {
    store?: BudgetStore;
    capUsd?: number;
    maxRequests?: number;
    reserveCostUsd?: number;
  }) {
    this.store = options?.store ?? new FileBudgetStore();
    this.capUsd = options?.capUsd ?? DAILY_LLM_SPEND_CAP_USD;
    this.maxRequests = options?.maxRequests ?? DAILY_MAX_EXTRACTION_REQUESTS;
    this.reserveCostUsd = options?.reserveCostUsd ?? CONSERVATIVE_REQUEST_COST_USD;
  }

  private runSerialized<T>(task: () => Promise<T>): Promise<T> {
    const next = this.writeQueue.then(task, task);
    this.writeQueue = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }

  private toStatus(record: DailyBudgetRecord): ExtractionBudgetStatus {
    return {
      remainingRequestsToday: Math.max(
        0,
        this.maxRequests - record.requestCount
      ),
      dailyRequestLimit: this.maxRequests,
      remainingBudgetUsd: Number(
        Math.max(0, this.capUsd - record.spentUsd).toFixed(4)
      ),
      dailyBudgetCapUsd: this.capUsd,
    };
  }

  async reserveRequest(dateUtc = getTodayUtcDateKey()): Promise<BudgetReservationResult> {
    return this.runSerialized(async () => {
      const current = await this.store.readDay(dateUtc);

      if (current.requestCount >= this.maxRequests) {
        return {
          allowed: false,
          reservedCostUsd: 0,
          status: this.toStatus(current),
          reason: `Daily extraction request cap (${this.maxRequests} requests/day) has been reached. Please try again tomorrow or enter workloads manually.`,
        };
      }

      if (current.spentUsd + this.reserveCostUsd > this.capUsd) {
        return {
          allowed: false,
          reservedCostUsd: 0,
          status: this.toStatus(current),
          reason: `Daily LLM spending cap ($${this.capUsd.toFixed(2)}/day) has been reached. Please try again tomorrow or enter workloads manually.`,
        };
      }

      const updated: DailyBudgetRecord = {
        dateUtc,
        requestCount: current.requestCount + 1,
        spentUsd: Number((current.spentUsd + this.reserveCostUsd).toFixed(6)),
      };
      await this.store.writeDay(updated);

      return {
        allowed: true,
        reservedCostUsd: this.reserveCostUsd,
        status: this.toStatus(updated),
      };
    });
  }

  async reconcileActualUsage(
    reservedCostUsd: number,
    actualCostUsd: number | null,
    dateUtc = getTodayUtcDateKey()
  ): Promise<ExtractionBudgetStatus> {
    return this.runSerialized(async () => {
      const current = await this.store.readDay(dateUtc);
      if (actualCostUsd === null) {
        return this.toStatus(current);
      }

      const adjustedSpent = Math.max(
        0,
        Number(
          (current.spentUsd - reservedCostUsd + actualCostUsd).toFixed(6)
        )
      );

      const updated: DailyBudgetRecord = {
        dateUtc,
        requestCount: current.requestCount,
        spentUsd: adjustedSpent,
      };
      await this.store.writeDay(updated);
      return this.toStatus(updated);
    });
  }

  async getStatus(dateUtc = getTodayUtcDateKey()): Promise<ExtractionBudgetStatus> {
    return this.runSerialized(async () => {
      const current = await this.store.readDay(dateUtc);
      return this.toStatus(current);
    });
  }
}

export const dailyBudgetGuard = new DailyBudgetGuard();
