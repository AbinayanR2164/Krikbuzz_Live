// Sliding-window rate limiter: 5 messages per 10 seconds per key
const WINDOW_MS = 10_000;
const MAX_MESSAGES = 5;

function createRateLimiter({ windowMs = WINDOW_MS, max = MAX_MESSAGES } = {}) {
  const buckets = new Map(); // key -> number[] (timestamps in ms)

  function check(key, now = Date.now()) {
    const cutoff = now - windowMs;
    const prev = buckets.get(key) || [];
    const recent = prev.filter((ts) => ts > cutoff);

    if (recent.length >= max) {
      const oldest = recent[0];
      const retryAfterMs = Math.max(100, windowMs - (now - oldest));
      buckets.set(key, recent);
      return { allowed: false, remaining: 0, retryAfterMs };
    }

    recent.push(now);
    buckets.set(key, recent);
    return { allowed: true, remaining: max - recent.length, retryAfterMs: 0 };
  }

  function reset(key) {
    if (key) buckets.delete(key);
    else buckets.clear();
  }

  return { check, reset };
}

module.exports = { createRateLimiter };
