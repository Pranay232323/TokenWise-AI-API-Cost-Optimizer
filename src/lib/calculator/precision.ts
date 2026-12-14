const INTERNAL_SCALE_DIGITS = 12;
const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);
const TEN = BigInt(10);
const INTERNAL_SCALE = TEN ** BigInt(INTERNAL_SCALE_DIGITS);
const ONE_MILLION = BigInt(1_000_000);
const ONE_HUNDRED = BigInt(100);

/**
 * Parses a finite JavaScript number into a BigInt scaled by 10^12 without
 * floating-point multiplication drift.
 */
export function toScaled(value: number): bigint {
  if (!Number.isFinite(value)) {
    throw new Error(`Expected finite number, received ${value}`);
  }

  const normalized = normalizeScientific(value.toString());
  const negative = normalized.startsWith("-");
  const unsigned = negative ? normalized.slice(1) : normalized;

  const [intPart = "0", fracPart = ""] = unsigned.split(".");
  const paddedFrac = (fracPart + "0".repeat(INTERNAL_SCALE_DIGITS)).slice(
    0,
    INTERNAL_SCALE_DIGITS
  );

  // Round half-up if input had more than 12 decimal places
  let scaled = BigInt(intPart || "0") * INTERNAL_SCALE + BigInt(paddedFrac || "0");
  if (fracPart.length > INTERNAL_SCALE_DIGITS) {
    const nextDigit = Number(fracPart[INTERNAL_SCALE_DIGITS] ?? "0");
    if (nextDigit >= 5) {
      scaled += ONE;
    }
  }

  return negative ? -scaled : scaled;
}

function normalizeScientific(raw: string): string {
  if (!raw.includes("e") && !raw.includes("E")) {
    return raw;
  }

  const [mantissa, expStr] = raw.toLowerCase().split("e");
  const exponent = Number(expStr);
  const negative = mantissa.startsWith("-");
  const unsigned = negative ? mantissa.slice(1) : mantissa;
  const [intPart = "", fracPart = ""] = unsigned.split(".");
  const digits = `${intPart}${fracPart}`;
  const decimalPos = intPart.length + exponent;

  let result: string;
  if (decimalPos <= 0) {
    result = `0.${"0".repeat(-decimalPos)}${digits}`;
  } else if (decimalPos >= digits.length) {
    result = `${digits}${"0".repeat(decimalPos - digits.length)}`;
  } else {
    result = `${digits.slice(0, decimalPos)}.${digits.slice(decimalPos)}`;
  }

  return negative ? `-${result}` : result;
}

/**
 * Exact half-up BigInt division: round(numerator / denominator).
 */
export function divRoundHalfUp(numerator: bigint, denominator: bigint): bigint {
  if (denominator === ZERO) {
    throw new Error("Division by zero");
  }
  const negative = (numerator < ZERO) !== (denominator < ZERO);
  const absNum = numerator < ZERO ? -numerator : numerator;
  const absDen = denominator < ZERO ? -denominator : denominator;

  const quotient = absNum / absDen;
  const remainder = absNum % absDen;
  const rounded = remainder * TWO >= absDen ? quotient + ONE : quotient;

  return negative ? -rounded : rounded;
}

/**
 * Converts a scaled BigInt back into a rounded JS number at the requested
 * decimal precision (default 8 decimals for exact downstream comparisons,
 * preventing premature cent-level rounding).
 */
export function fromScaled(scaled: bigint, decimals = 8): number {
  const factor = TEN ** BigInt(INTERNAL_SCALE_DIGITS - decimals);
  const rounded = factor > ONE ? divRoundHalfUp(scaled, factor) : scaled;
  return Number(rounded) / 10 ** decimals;
}

/**
 * Computes exact scaled USD cost for `tokens` at `pricePer1M` USD per 1M tokens.
 */
export function computeTokenCostScaled(
  tokensScaled: bigint,
  pricePer1M: number
): bigint {
  const priceScaled = toScaled(pricePer1M);
  return divRoundHalfUp(
    tokensScaled * priceScaled,
    ONE_MILLION * INTERNAL_SCALE
  );
}

/**
 * Splits a scaled quantity by a percentage (0-100) using exact half-up scaling,
 * returning [portion, remainder] whose sum equals totalScaled.
 */
export function splitByPercentageScaled(
  totalScaled: bigint,
  percentage: number
): [bigint, bigint] {
  const pctScaled = toScaled(percentage);
  const portion = divRoundHalfUp(
    totalScaled * pctScaled,
    ONE_HUNDRED * INTERNAL_SCALE
  );
  const remainder = totalScaled - portion;
  return [portion, remainder];
}

export function formatUsd(amount: number): string {
  if (!Number.isFinite(amount)) return "—";
  if (amount === 0) return "$0.00";

  const abs = Math.abs(amount);
  const decimals = abs > 0 && abs < 0.01 ? 4 : 2;

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

export function formatPercent(value: number): string {
  if (!Number.isFinite(value)) return "0%";
  const rounded = Math.round(value * 10) / 10;
  return `${rounded}%`;
}
