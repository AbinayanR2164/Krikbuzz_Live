import { describe, it, expect } from "vitest";
import { createRateLimiter } from "../src/middleware/rateLimit.js";
import { checkRuleBasedModeration } from "../src/services/moderation.js";

describe("chat rate limiter (5 msgs / 10s)", () => {
  it("allows up to 5 messages in 10 seconds and blocks the 6th", () => {
    const limiter = createRateLimiter({ windowMs: 10_000, max: 5 });
    const base = 1_000_000;

    for (let i = 0; i < 5; i++) {
      expect(limiter.check("user-1", base + i * 500).allowed).toBe(true);
    }

    const sixth = limiter.check("user-1", base + 3_000);
    expect(sixth.allowed).toBe(false);
    expect(sixth.retryAfterMs).toBeGreaterThan(0);

    // After 10 seconds elapse from the first message, user can send again
    expect(limiter.check("user-1", base + 10_001).allowed).toBe(true);
  });

  it("tracks limits independently per user", () => {
    const limiter = createRateLimiter({ windowMs: 10_000, max: 5 });
    const now = 5_000_000;

    for (let i = 0; i < 5; i++) {
      limiter.check("user-a", now);
    }
    expect(limiter.check("user-a", now).allowed).toBe(false);
    expect(limiter.check("user-b", now).allowed).toBe(true);
  });
});

describe("chat rule-based moderation", () => {
  it("allows normal cricket banter", () => {
    expect(checkRuleBasedModeration("What a massive six by Kohli!").blocked).toBe(false);
    expect(checkRuleBasedModeration("Bad bowling, easy four!").blocked).toBe(false);
  });

  it("blocks abusive or spam messages", () => {
    expect(checkRuleBasedModeration("You are an idiot").blocked).toBe(true);
    expect(checkRuleBasedModeration("what the fuck was that").blocked).toBe(true);
    expect(checkRuleBasedModeration("free crypto double your money").blocked).toBe(true);
  });
});
