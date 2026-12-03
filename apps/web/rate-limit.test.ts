import { describe, expect, it } from "vitest";
import { checkRateLimit, clientKeyFromHeaders } from "./rate-limit.js";

describe("rate-limit", () => {
  it("reads forwarded IP", () => {
    expect(
      clientKeyFromHeaders({ "x-forwarded-for": "1.2.3.4, 5.6.7.8" }),
    ).toBe("1.2.3.4");
  });

  it("allows a burst then blocks", () => {
    const key = `test-${Math.random()}`;
    let last = checkRateLimit(key);
    for (let i = 0; i < 20; i += 1) {
      last = checkRateLimit(key);
    }
    expect(last.allowed).toBe(false);
    expect(last.retryAfterSec).toBeGreaterThan(0);
  });
});
