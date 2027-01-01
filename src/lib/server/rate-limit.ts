import type { NextRequest } from "next/server";

interface Bucket {
  timestamps: number[];
}

const buckets = new Map<string, Bucket>();

// Periodic cleanup to avoid unbounded memory growth
let lastCleanup = Date.now();
function cleanup(windowMs: number, now: number) {
  if (now - lastCleanup < 60_000) return;
  lastCleanup = now;
  const cutoff = now - windowMs;
  for (const [key, bucket] of buckets.entries()) {
    bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);
    if (bucket.timestamps.length === 0) buckets.delete(key);
  }
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
}

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  cleanup(Math.max(windowMs, 15 * 60_000), now);

  const cutoff = now - windowMs;
  const existing = buckets.get(key) || { timestamps: [] };
  const valid = existing.timestamps.filter((t) => t > cutoff);

  if (valid.length >= maxRequests) {
    const oldest = valid[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    existing.timestamps = valid;
    buckets.set(key, existing);
    return { allowed: false, retryAfterSeconds, remaining: 0 };
  }

  valid.push(now);
  existing.timestamps = valid;
  buckets.set(key, existing);
  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: Math.max(0, maxRequests - valid.length),
  };
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return req.headers.get("x-real-ip") || "local";
}

export function resetRateLimitsForTests() {
  buckets.clear();
}
