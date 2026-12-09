import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { rateLimit } from "./rate-limit";

describe("rateLimit", () => {
  it("allows requests inside the window and blocks the next one", () => {
    const key = `test-${crypto.randomUUID()}`;
    const start = 1_000_000;
    for (let i = 0; i < 3; i += 1) {
      assert.deepEqual(rateLimit(key, 3, 10_000, start + i), { ok: true });
    }
    const blocked = rateLimit(key, 3, 10_000, start + 4);
    assert.equal(blocked.ok, false);
    if (!blocked.ok) assert.ok(blocked.retryAfter >= 1);
  });

  it("opens the window again after it expires", () => {
    const key = `test-${crypto.randomUUID()}`;
    assert.equal(rateLimit(key, 1, 1_000, 5_000).ok, true);
    assert.equal(rateLimit(key, 1, 1_000, 5_500).ok, false);
    assert.equal(rateLimit(key, 1, 1_000, 6_500).ok, true);
  });
});
