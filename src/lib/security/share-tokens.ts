import { createHash, randomBytes } from "node:crypto";
import { shareTokenFormatSchema } from "@/schemas/workspace";

/**
 * Generates a 256-bit cryptographically random URL-safe share token.
 * Raw tokens are returned once at creation time and never persisted.
 */
export function generateShareToken(): string {
  return randomBytes(32).toString("base64url");
}

/**
 * Computes the SHA-256 hex digest stored in `shared_reports.token_hash`.
 */
export function hashShareToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

/**
 * Extracts a non-sensitive short prefix for owner display in the share manager.
 */
export function getShareTokenPrefix(rawToken: string): string {
  return rawToken.slice(0, 8);
}

export function isShareTokenFormatValid(rawToken: string): boolean {
  return shareTokenFormatSchema.safeParse(rawToken).success;
}
