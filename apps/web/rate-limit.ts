type Bucket = {
  count: number;
  resetAt: number;
};

const WINDOW_MS = 60_000;
const LIMIT = 12;
const buckets = new Map<string, Bucket>();

export function clientKeyFromHeaders(
  headers: Record<string, string | string[] | undefined>,
  fallback = "unknown",
): string {
  const forwarded = headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return forwarded[0].split(",")[0].trim();
  }
  const realIp = headers["x-real-ip"];
  if (typeof realIp === "string" && realIp.trim()) return realIp.trim();
  return fallback;
}

export function checkRateLimit(clientKey: string): {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSec: number;
  reason?: string;
} {
  const now = Date.now();
  const existing = buckets.get(clientKey);
  if (!existing || existing.resetAt <= now) {
    buckets.set(clientKey, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, limit: LIMIT, remaining: LIMIT - 1, retryAfterSec: 0 };
  }
  if (existing.count >= LIMIT) {
    return {
      allowed: false,
      limit: LIMIT,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
      reason: "Rate limit exceeded. Try again in a minute.",
    };
  }
  existing.count += 1;
  return {
    allowed: true,
    limit: LIMIT,
    remaining: Math.max(0, LIMIT - existing.count),
    retryAfterSec: 0,
  };
}
