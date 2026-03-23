import { describe, expect, it } from "vitest";
import { rateLimit } from "@/lib/rate-limit";

describe("rate limit", () => {
  it("blocks after the configured number of attempts", () => {
    const key = `test-key-${Date.now()}`;

    expect(rateLimit(key, 2, 10_000).allowed).toBe(true);
    expect(rateLimit(key, 2, 10_000).allowed).toBe(true);
    expect(rateLimit(key, 2, 10_000).allowed).toBe(false);
  });
});
