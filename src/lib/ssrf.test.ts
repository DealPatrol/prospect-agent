import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fetchPublicPage, isPrivateIp } from "./ssrf";

describe("isPrivateIp", () => {
  it("blocks loopback, private, and link-local addresses", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "192.168.1.9", "172.16.0.4", "169.254.169.254", "::1"]) {
      assert.equal(isPrivateIp(ip), true, ip);
    }
  });

  it("allows ordinary public addresses", () => {
    assert.equal(isPrivateIp("93.184.216.34"), false);
    assert.equal(isPrivateIp("1.1.1.1"), false);
  });
});

describe("fetchPublicPage", () => {
  it("does not fetch LinkedIn", async () => {
    const result = await fetchPublicPage("https://www.linkedin.com/in/someone");
    assert.ok("skipped" in result);
    assert.match(result.skipped, /LinkedIn/i);
  });

  it("rejects localhost before any request", async () => {
    const result = await fetchPublicPage("http://127.0.0.1/secret");
    assert.ok("skipped" in result);
    assert.match(result.skipped, /not a public website/i);
  });
});
