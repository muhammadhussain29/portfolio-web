import "server-only";

/**
 * In-memory sliding-window rate limiter.
 *
 * Limitation (documented in CONTACT_SETUP.md): state lives in the memory of a
 * single server instance. On serverless or multi-instance hosting each
 * instance counts separately and counts reset on cold starts. For stricter
 * guarantees, back `take()` with a shared store such as Redis.
 */
export class SlidingWindowLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    /** Upper bound on tracked keys so the map cannot grow without limit. */
    private readonly maxKeys = 5000,
  ) {}

  /** Records an attempt. Returns whether it is allowed and when to retry. */
  take(key: string, now = Date.now()): { allowed: boolean; retryAfterSeconds: number; remaining: number } {
    const windowStart = now - this.windowMs;
    const recent = (this.hits.get(key) ?? []).filter((timestamp) => timestamp > windowStart);

    if (recent.length >= this.limit) {
      this.hits.set(key, recent);
      const retryAfterMs = recent[0] + this.windowMs - now;
      return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)), remaining: 0 };
    }

    recent.push(now);
    this.hits.delete(key); // re-insert to keep Map order ≈ least-recently-used
    this.hits.set(key, recent);
    this.prune(windowStart);
    return { allowed: true, retryAfterSeconds: 0, remaining: this.limit - recent.length };
  }

  /** Peek without recording (used for the global send cap). */
  check(key: string, now = Date.now()): { allowed: boolean; retryAfterSeconds: number } {
    const windowStart = now - this.windowMs;
    const recent = (this.hits.get(key) ?? []).filter((timestamp) => timestamp > windowStart);
    if (recent.length < this.limit) return { allowed: true, retryAfterSeconds: 0 };
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((recent[0] + this.windowMs - now) / 1000)) };
  }

  private prune(windowStart: number) {
    if (this.hits.size <= this.maxKeys) return;
    for (const [key, timestamps] of this.hits) {
      if (timestamps.every((timestamp) => timestamp <= windowStart)) this.hits.delete(key);
      if (this.hits.size <= this.maxKeys) return;
    }
    // Still too many active keys: evict the oldest entries.
    for (const key of this.hits.keys()) {
      this.hits.delete(key);
      if (this.hits.size <= this.maxKeys) return;
    }
  }
}
